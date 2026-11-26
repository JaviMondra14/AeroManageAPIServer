const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const aeropuertosRoutes = require('./routes/aeropuertos.routes.js');
const avionesRoutes = require('./routes/aviones.routes');
const vuelosRoutes = require('./routes/vuelos.routes');
const pasajerosRoutes = require('./routes/pasajeros.routes');
const reservacionesRoutes = require('./routes/reservaciones.routes');
const boletosRoutes = require('./routes/boletos.routes');
const equipajesRoutes = require('./routes/equipajes.routes');
const abordajesRoutes = require('./routes/abordajes.routes.js');
const aviacionRoutes = require('./routes/aviacion.routes.js');
const aviacionHistoricoRoutes = require('./routes/aviacion-historico.routes.js');
const { probarConexion } = require('./config/database');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/aeropuertos', aeropuertosRoutes);
app.use('/api/aviones', avionesRoutes);
app.use('/api/vuelos', vuelosRoutes);
app.use('/api/pasajeros', pasajerosRoutes);
app.use('/api/reservaciones', reservacionesRoutes);
app.use('/api/boletos', boletosRoutes);
app.use('/api/equipajes', equipajesRoutes);
app.use('/api/abordajes', abordajesRoutes);
app.use('/api/aviacion', aviacionRoutes);
app.use('/api/aviacion', aviacionHistoricoRoutes);
app.use(express.static(path.join(__dirname, '../public')));

// Endpoint principal
app.get('/api/health', (req, res) => {
    res.status(200).json({
        estado: 'correcto',
        proyecto: 'AeroManage API',
        mensaje: 'El servidor está funcionando correctamente'
    });
});

// Endpoint para comprobar MariaDB
app.get('/api/health/database', async (req, res) => {
    const conectado = await probarConexion();

    if (conectado) {
        return res.status(200).json({
            estado: 'correcto',
            base_datos: 'aeromanage',
            mensaje: 'Conexión con MariaDB exitosa'
        });
    }

    return res.status(503).json({
        estado: 'error',
        mensaje: 'No fue posible conectar con MariaDB'
    });
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`AeroManage API ejecutándose en el puerto ${PORT}`);
});
