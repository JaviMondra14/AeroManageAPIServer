
const express = require('express');
const router = express.Router();

// Consulta información de aeronaves en tiempo real
router.get('/estado', async (req, res) => {
    try {
        const parametros = new URLSearchParams({
            lamin: '18',
            lomin: '-103',
            lamax: '23',
            lomax: '-97'
        });

        const url = `https://opensky-network.org/api/states/all?${parametros}`;

        const respuesta = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            },
            signal: AbortSignal.timeout(15000)
        });

        if (respuesta.status === 429) {
            return res.status(503).json({
                mensaje: 'OpenSky alcanzó su límite de consultas. Intenta más tarde.'
            });
        }

        if (!respuesta.ok) {
            return res.status(502).json({
                mensaje: 'El servicio externo OpenSky no respondió correctamente.',
                codigo_externo: respuesta.status
            });
        }

        const datos = await respuesta.json();

        const estados = (datos.states || []).map(avion => ({
            icao24: avion[0],
            callsign: avion[1]?.trim() || null,
            pais_origen: avion[2],
            longitud: avion[5],
            latitud: avion[6],
            altitud_metros: avion[7],
            en_tierra: avion[8],
            velocidad_m_s: avion[9],
            rumbo: avion[10],
            velocidad_vertical_m_s: avion[11],
            ultima_actualizacion: avion[4]
                ? new Date(avion[4] * 1000).toISOString()
                : null
        }));

        res.json({
            fuente: 'OpenSky Network',
            descripcion: 'Información ADS-B de aeronaves detectadas en la región consultada.',
            region: {
                latitud_minima: 18,
                latitud_maxima: 23,
                longitud_minima: -103,
                longitud_maxima: -97
            },
            hora_consulta: datos.time
                ? new Date(datos.time * 1000).toISOString()
                : null,
            total_aeronaves: estados.length,
            aeronaves: estados
        });

    } catch (error) {
        console.error('Error al consultar OpenSky:', error);

        if (error.name === 'TimeoutError') {
            return res.status(504).json({
                mensaje: 'OpenSky tardó demasiado en responder.'
            });
        }

        res.status(500).json({
            mensaje: 'Error al consultar el servicio externo de aviación.'
        });
    }
});

module.exports = router;
