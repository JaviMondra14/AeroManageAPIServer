const express = require('express');
const crypto = require('crypto');
const { pool } = require('../config/database');

const router = express.Router();

// OpenSky: región de México
const OPENSKY_URL =
    'https://opensky-network.org/api/states/all?lamin=18&lomin=-103&lamax=23&lomax=-97';

// Convierte Unix timestamp a formato DATETIME UTC para MariaDB
function convertirFecha(timestamp) {
    if (!timestamp) return null;

    const fecha = new Date(timestamp * 1000);

    if (Number.isNaN(fecha.getTime())) return null;

    return fecha.toISOString().slice(0, 19).replace('T', ' ');
}

// Genera una huella para identificar capturas repetidas
function generarHash(aeronave) {
    const datos = JSON.stringify({
        icao24: aeronave.icao24,
        callsign: aeronave.callsign,
        pais_origen: aeronave.pais_origen,
        longitud: aeronave.longitud,
        latitud: aeronave.latitud,
        altitud_metros: aeronave.altitud_metros,
        en_tierra: aeronave.en_tierra,
        velocidad_m_s: aeronave.velocidad_m_s,
        rumbo: aeronave.rumbo,
        velocidad_vertical_m_s: aeronave.velocidad_vertical_m_s,
        ultima_actualizacion_api: aeronave.ultima_actualizacion_api
    });

    return crypto.createHash('sha256').update(datos).digest('hex');
}


// POST Consulta OpenSky y guarda las aeronaves en MariaDB

router.post('/guardar', async (req, res) => {
    try {
        const respuestaAPI = await fetch(OPENSKY_URL, {
            signal: AbortSignal.timeout(20000)
        });

        if (!respuestaAPI.ok) {
            return res.status(respuestaAPI.status).json({
                error: 'No fue posible consultar OpenSky Network',
                status: respuestaAPI.status
            });
        }

        const datosAPI = await respuestaAPI.json();
        const estados = datosAPI.states || [];

        let insertados = 0;
        let duplicados = 0;

        for (const estado of estados) {
            const aeronave = {
                icao24: estado[0],
                callsign: estado[1]?.trim() || null,
                pais_origen: estado[2] || null,
                longitud: estado[5],
                latitud: estado[6],
                altitud_metros: estado[7],
                en_tierra: estado[8],
                velocidad_m_s: estado[9],
                rumbo: estado[10],
                velocidad_vertical_m_s: estado[11],
                ultima_actualizacion_api: convertirFecha(estado[4])
            };

            // Omitir aeronaves sin identificador
            if (!aeronave.icao24) continue;

            const hash = generarHash(aeronave);

            const resultado = await pool.query(
                `INSERT IGNORE INTO historico_aviacion (
                    icao24,
                    callsign,
                    pais_origen,
                    longitud,
                    latitud,
                    altitud_metros,
                    en_tierra,
                    velocidad_m_s,
                    rumbo,
                    velocidad_vertical_m_s,
                    ultima_actualizacion_api,
                    captura_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    aeronave.icao24,
                    aeronave.callsign,
                    aeronave.pais_origen,
                    aeronave.longitud,
                    aeronave.latitud,
                    aeronave.altitud_metros,
                    aeronave.en_tierra,
                    aeronave.velocidad_m_s,
                    aeronave.rumbo,
                    aeronave.velocidad_vertical_m_s,
                    aeronave.ultima_actualizacion_api,
                    hash
                ]
            );

            if (resultado.affectedRows === 1) {
                insertados++;
            } else {
                duplicados++;
            }
        }

        res.json({
            mensaje: 'Consulta de OpenSky procesada correctamente',
            aeronaves_recibidas: estados.length,
            registros_insertados: insertados,
            registros_duplicados_omitidos: duplicados
        });

    } catch (error) {
        console.error('Error al guardar histórico de aviación:', error);

        res.status(500).json({
            error: 'Error al consultar o guardar información de aviación',
            detalle: error.message
        });
    }
});


// GET Consulta los registros históricos almacenados

router.get('/historico', async (req, res) => {
    try {
        const limite = Math.min(
            Math.max(parseInt(req.query.limite) || 50, 1),
            200
        );

        const registros = await pool.query(
            `SELECT
                id_registro,
                icao24,
                callsign,
                pais_origen,
                longitud,
                latitud,
                altitud_metros,
                en_tierra,
                velocidad_m_s,
                rumbo,
                velocidad_vertical_m_s,
                ultima_actualizacion_api,
                fecha_consulta
             FROM historico_aviacion
             ORDER BY fecha_consulta DESC
             LIMIT ?`,
            [limite]
        );

        res.json({
            total: registros.length,
            datos: registros
        });

    } catch (error) {
        console.error('Error al consultar histórico:', error);

        res.status(500).json({
            error: 'No fue posible consultar el histórico de aviación'
        });
    }
});


// GET Consulta historial de una aeronave específica

router.get('/historico/:icao24', async (req, res) => {
    try {
        const icao24 = req.params.icao24.toLowerCase();

        const registros = await pool.query(
            `SELECT *
             FROM historico_aviacion
             WHERE icao24 = ?
             ORDER BY fecha_consulta DESC
             LIMIT 200`,
            [icao24]
        );

        res.json({
            icao24,
            total: registros.length,
            datos: registros
        });

    } catch (error) {
        console.error('Error al consultar histórico de aeronave:', error);

        res.status(500).json({
            error: 'No fue posible consultar el historial de la aeronave'
        });
    }
});

module.exports = router;