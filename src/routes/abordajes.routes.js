const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

const ESTADOS_ABORDAJE = [
    'pendiente',
    'abordado',
    'no_presentado'
];

function idValido(id) {
    return Number.isInteger(Number(id)) && Number(id) > 0;
}

function fechaValida(fecha) {
    if (fecha === null || fecha === undefined || fecha === '') {
        return true;
    }

    if (typeof fecha !== 'string') return false;

    const formato = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;
    const partes = fecha.match(formato);

    if (!partes) return false;

    const anio = Number(partes[1]);
    const mes = Number(partes[2]);
    const dia = Number(partes[3]);
    const hora = Number(partes[4]);
    const minuto = Number(partes[5]);
    const segundo = Number(partes[6]);

    if (anio < 1000 || mes < 1 || mes > 12) return false;
    if (hora > 23 || minuto > 59 || segundo > 59) return false;

    const diasMes = new Date(Date.UTC(anio, mes, 0)).getUTCDate();

    return dia >= 1 && dia <= diasMes;
}

async function validarDatos(idBoleto, idVuelo, estado) {
    if (!idValido(idBoleto) || !idValido(idVuelo)) {
        return {
            valido: false,
            mensaje: 'El ID del boleto y el ID del vuelo deben ser números enteros positivos.'
        };
    }

    if (!ESTADOS_ABORDAJE.includes(estado)) {
        return {
            valido: false,
            mensaje: 'Estado de abordaje no válido.'
        };
    }

    const boletos = await pool.query(
        `SELECT id_boleto, id_vuelo, estado
         FROM boletos
         WHERE id_boleto = ?`,
        [idBoleto]
    );

    if (boletos.length === 0) {
        return {
            valido: false,
            mensaje: 'El boleto indicado no existe.'
        };
    }

    const boleto = boletos[0];

    if (Number(boleto.id_vuelo) !== Number(idVuelo)) {
        return {
            valido: false,
            mensaje: 'El boleto no pertenece al vuelo indicado.'
        };
    }

    if (boleto.estado !== 'emitido') {
        return {
            valido: false,
            mensaje: 'El boleto debe estar emitido para registrar el abordaje.'
        };
    }

    const vuelos = await pool.query(
        `SELECT id_vuelo, estado
         FROM vuelos
         WHERE id_vuelo = ?`,
        [idVuelo]
    );

    if (vuelos.length === 0) {
        return {
            valido: false,
            mensaje: 'El vuelo indicado no existe.'
        };
    }

    const vuelo = vuelos[0];

    if (!['programado', 'abordando'].includes(vuelo.estado)) {
        return {
            valido: false,
            mensaje: 'No se puede registrar un abordaje para un vuelo que no está programado o en proceso de abordaje.'
        };
    }

    if (estado === 'abordado' && vuelo.estado !== 'abordando') {
        return {
            valido: false,
            mensaje: 'El vuelo debe estar en estado abordando para confirmar el abordaje del pasajero.'
        };
    }

    return { valido: true };
}

// GET: Consultar todos los abordajes
router.get('/', async (req, res) => {
    try {
        const resultado = await pool.query(
            `SELECT
                a.id_abordaje,
                a.id_boleto,
                a.id_vuelo,
                a.puerta,
                a.fecha_hora,
                a.estado,
                b.asiento,
                p.nombres,
                p.apellidos,
                v.codigo_vuelo
             FROM abordajes a
             INNER JOIN boletos b ON a.id_boleto = b.id_boleto
             INNER JOIN pasajeros p ON b.id_pasajero = p.id_pasajero
             INNER JOIN vuelos v ON a.id_vuelo = v.id_vuelo
             ORDER BY a.id_abordaje`
        );

        res.json({
            total: resultado.length,
            abordajes: resultado
        });
    } catch (error) {
        console.error('Error al consultar abordajes:', error);
        res.status(500).json({
            mensaje: 'Error al consultar los abordajes.'
        });
    }
});

// GET: Consultar un abordaje por ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: 'ID de abordaje no válido.'
            });
        }

        const resultado = await pool.query(
            `SELECT
                a.id_abordaje,
                a.id_boleto,
                a.id_vuelo,
                a.puerta,
                a.fecha_hora,
                a.estado,
                b.asiento,
                p.nombres,
                p.apellidos,
                v.codigo_vuelo
             FROM abordajes a
             INNER JOIN boletos b ON a.id_boleto = b.id_boleto
             INNER JOIN pasajeros p ON b.id_pasajero = p.id_pasajero
             INNER JOIN vuelos v ON a.id_vuelo = v.id_vuelo
             WHERE a.id_abordaje = ?`,
            [id]
        );

        if (resultado.length === 0) {
            return res.status(404).json({
                mensaje: 'Abordaje no encontrado.'
            });
        }

        res.json(resultado[0]);
    } catch (error) {
        console.error('Error al consultar abordaje:', error);
        res.status(500).json({
            mensaje: 'Error al consultar el abordaje.'
        });
    }
});

// POST: Registrar un abordaje
router.post('/', async (req, res) => {
    try {
        const {
            id_boleto,
            id_vuelo,
            puerta,
            fecha_hora,
            estado = 'pendiente'
        } = req.body;

        if (id_boleto === undefined || id_vuelo === undefined) {
            return res.status(400).json({
                mensaje: 'Los campos id_boleto e id_vuelo son obligatorios.'
            });
        }

        if (puerta !== undefined && puerta !== null &&
            (typeof puerta !== 'string' || puerta.length > 10)) {
            return res.status(400).json({
                mensaje: 'La puerta debe ser un texto de máximo 10 caracteres.'
            });
        }

        if (!fechaValida(fecha_hora)) {
            return res.status(400).json({
                mensaje: 'La fecha debe tener el formato YYYY-MM-DD HH:mm:ss.'
            });
        }

        const validacion = await validarDatos(
            id_boleto,
            id_vuelo,
            estado
        );

        if (!validacion.valido) {
            return res.status(400).json({
                mensaje: validacion.mensaje
            });
        }

        const existente = await pool.query(
            'SELECT id_abordaje FROM abordajes WHERE id_boleto = ?',
            [id_boleto]
        );

        if (existente.length > 0) {
            return res.status(409).json({
                mensaje: 'Este boleto ya tiene un registro de abordaje.'
            });
        }

        const resultado = await pool.query(
            `INSERT INTO abordajes
                (id_boleto, id_vuelo, puerta, fecha_hora, estado)
             VALUES (?, ?, ?, ?, ?)`,
            [
                id_boleto,
                id_vuelo,
                puerta || null,
                fecha_hora || null,
                estado
            ]
        );

        res.status(201).json({
            mensaje: 'Abordaje registrado correctamente.',
            id_abordaje: Number(resultado.insertId)
        });
    } catch (error) {
        console.error('Error al registrar abordaje:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensaje: 'El boleto ya cuenta con un registro de abordaje.'
            });
        }

        res.status(500).json({
            mensaje: 'Error al registrar el abordaje.'
        });
    }
});

// PUT: Actualizar un abordaje
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const {
            id_boleto,
            id_vuelo,
            puerta,
            fecha_hora,
            estado
        } = req.body;

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: 'ID de abordaje no válido.'
            });
        }

        if (
            id_boleto === undefined ||
            id_vuelo === undefined ||
            estado === undefined
        ) {
            return res.status(400).json({
                mensaje: 'Se requieren id_boleto, id_vuelo y estado.'
            });
        }

        if (puerta !== undefined && puerta !== null &&
            (typeof puerta !== 'string' || puerta.length > 10)) {
            return res.status(400).json({
                mensaje: 'La puerta debe ser un texto de máximo 10 caracteres.'
            });
        }

        if (!fechaValida(fecha_hora)) {
            return res.status(400).json({
                mensaje: 'La fecha debe tener el formato YYYY-MM-DD HH:mm:ss.'
            });
        }

        const actual = await pool.query(
            'SELECT id_abordaje FROM abordajes WHERE id_abordaje = ?',
            [id]
        );

        if (actual.length === 0) {
            return res.status(404).json({
                mensaje: 'Abordaje no encontrado.'
            });
        }

        const validacion = await validarDatos(
            id_boleto,
            id_vuelo,
            estado
        );

        if (!validacion.valido) {
            return res.status(400).json({
                mensaje: validacion.mensaje
            });
        }

        const duplicado = await pool.query(
            `SELECT id_abordaje
             FROM abordajes
             WHERE id_boleto = ? AND id_abordaje <> ?`,
            [id_boleto, id]
        );

        if (duplicado.length > 0) {
            return res.status(409).json({
                mensaje: 'El boleto ya está asociado a otro registro de abordaje.'
            });
        }

        await pool.query(
            `UPDATE abordajes
             SET id_boleto = ?,
                 id_vuelo = ?,
                 puerta = ?,
                 fecha_hora = ?,
                 estado = ?
             WHERE id_abordaje = ?`,
            [
                id_boleto,
                id_vuelo,
                puerta || null,
                fecha_hora || null,
                estado,
                id
            ]
        );

        res.json({
            mensaje: 'Abordaje actualizado correctamente.'
        });
    } catch (error) {
        console.error('Error al actualizar abordaje:', error);
        res.status(500).json({
            mensaje: 'Error al actualizar el abordaje.'
        });
    }
});

// PATCH: Cambiar el estado del abordaje
router.patch('/:id/estado', async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: 'ID de abordaje no válido.'
            });
        }

        if (!ESTADOS_ABORDAJE.includes(estado)) {
            return res.status(400).json({
                mensaje: 'Estado no válido. Utiliza pendiente, abordado o no_presentado.'
            });
        }

        const registros = await pool.query(
            `SELECT a.id_abordaje, a.id_vuelo
             FROM abordajes a
             WHERE a.id_abordaje = ?`,
            [id]
        );

        if (registros.length === 0) {
            return res.status(404).json({
                mensaje: 'Abordaje no encontrado.'
            });
        }

        if (estado === 'abordado') {
            const vuelos = await pool.query(
                'SELECT estado FROM vuelos WHERE id_vuelo = ?',
                [registros[0].id_vuelo]
            );

            if (vuelos.length === 0 || vuelos[0].estado !== 'abordando') {
                return res.status(400).json({
                    mensaje: 'El vuelo debe estar en estado abordando para confirmar el abordaje.'
                });
            }
        }

        await pool.query(
            'UPDATE abordajes SET estado = ? WHERE id_abordaje = ?',
            [estado, id]
        );

        res.json({
            mensaje: 'Estado del abordaje actualizado correctamente.',
            estado
        });
    } catch (error) {
        console.error('Error al cambiar estado del abordaje:', error);
        res.status(500).json({
            mensaje: 'Error al cambiar el estado del abordaje.'
        });
    }
});

// DELETE: Eliminar un registro de abordaje
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: 'ID de abordaje no válido.'
            });
        }

        const resultado = await pool.query(
            'DELETE FROM abordajes WHERE id_abordaje = ?',
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: 'Abordaje no encontrado.'
            });
        }

        res.json({
            mensaje: 'Abordaje eliminado correctamente.'
        });
    } catch (error) {
        console.error('Error al eliminar abordaje:', error);
        res.status(500).json({
            mensaje: 'Error al eliminar el abordaje.'
        });
    }
});

module.exports = router;
