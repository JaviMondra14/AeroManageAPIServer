const mariadb = require('mariadb');
require('dotenv').config();

const pool = mariadb.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 10
});

// Prueba de conexión a MariaDB
async function probarConexion() {
    let connection;

    try {
        connection = await pool.getConnection();

        const resultado = await connection.query(
            'SELECT DATABASE() AS base_datos, VERSION() AS version'
        );

        console.log('Conexión con MariaDB establecida correctamente.');
        console.log('Base de datos:', resultado[0].base_datos);
        console.log('Versión:', resultado[0].version);

        return true;

    } catch (error) {
        console.error('Error al conectar con MariaDB:', error.message);
        return false;

    } finally {
        if (connection) connection.release();
    }
}

module.exports = {
    pool,
    probarConexion
};
