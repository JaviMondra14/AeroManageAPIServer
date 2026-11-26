const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// GET: consultar todos los aeropuertos
router.get('/', async (req, res) => {
    try {
        const aeropuertos = await pool.query(
            'SELECT * FROM aeropuertos ORDER BY nombre'
        );

        res.status(200).json({
            total: aeropuertos.length,
            datos: aeropuertos
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensaje: 'Error al consultar los aeropuertos'
        });
    }
});

// GET: consultar un aeropuerto por ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                mensaje: 'El ID debe ser numérico'
            });
        }

        const resultado = await pool.query(
            'SELECT * FROM aeropuertos WHERE id_aeropuerto = ?',
            [id]
        );

        if (resultado.length === 0) {
            return res.status(404).json({
                mensaje: 'Aeropuerto no encontrado'
            });
        }

        res.status(200).json(resultado[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensaje: 'Error al consultar el aeropuerto'
        });
    }
});

// POST: registrar un aeropuerto
router.post('/', async (req, res) => {
    try {
        const {
            codigo_iata,
            codigo_icao,
            nombre,
            ciudad,
            pais,
            zona_horaria
        } = req.body;

        if (!codigo_iata || !codigo_icao || !nombre || !ciudad || !pais) {
            return res.status(400).json({
                mensaje: 'Faltan campos obligatorios'
            });
        }

        const resultado = await pool.query(
            `INSERT INTO aeropuertos
            (codigo_iata, codigo_icao, nombre, ciudad, pais, zona_horaria)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                codigo_iata,
                codigo_icao,
                nombre,
                ciudad,
                pais,
                zona_horaria || null
            ]
        );

        res.status(201).json({
            mensaje: 'Aeropuerto registrado correctamente',
            id_aeropuerto: Number(resultado.insertId)
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensaje: 'El código IATA o ICAO ya está registrado'
            });
        }

        res.status(500).json({
            mensaje: 'Error al registrar el aeropuerto'
        });
    }
});

// PUT: actualizar un aeropuerto
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                mensaje: 'El ID debe ser numérico'
            });
        }

        const {
            codigo_iata,
            codigo_icao,
            nombre,
            ciudad,
            pais,
            zona_horaria
        } = req.body;

        if (!codigo_iata || !codigo_icao || !nombre || !ciudad || !pais) {
            return res.status(400).json({
                mensaje: 'Faltan campos obligatorios'
            });
        }

        const resultado = await pool.query(
            `UPDATE aeropuertos SET
                codigo_iata = ?,
                codigo_icao = ?,
                nombre = ?,
                ciudad = ?,
                pais = ?,
                zona_horaria = ?
            WHERE id_aeropuerto = ?`,
            [
                codigo_iata,
                codigo_icao,
                nombre,
                ciudad,
                pais,
                zona_horaria || null,
                id
            ]
        );

        if (Number(resultado.affectedRows) === 0) {
            return res.status(404).json({
                mensaje: 'Aeropuerto no encontrado o sin cambios'
            });
        }

        res.status(200).json({
            mensaje: 'Aeropuerto actualizado correctamente'
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensaje: 'El código IATA o ICAO ya está registrado'
            });
        }

        res.status(500).json({
            mensaje: 'Error al actualizar el aeropuerto'
        });
    }
});

// DELETE: eliminar un aeropuerto
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                mensaje: 'El ID debe ser numérico'
            });
        }

        const resultado = await pool.query(
            'DELETE FROM aeropuertos WHERE id_aeropuerto = ?',
            [id]
        );

        if (Number(resultado.affectedRows) === 0) {
            return res.status(404).json({
                mensaje: 'Aeropuerto no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Aeropuerto eliminado correctamente'
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                mensaje: 'No se puede eliminar: el aeropuerto está asociado a vuelos'
            });
        }

        res.status(500).json({
            mensaje: 'Error al eliminar el aeropuerto'
        });
    }
});

module.exports = router;
