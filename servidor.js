const express = require('express');
const mongoose = require('mongoose');

const app = express();

app.use(express.json());

const MONGODB_URI = 'mongodb+srv://jacobogarcesoquendo:aFJzVMGN3o7fA38A@cluster0.mqwbn.mongodb.net/fabian-zapata'

const conectarDB = async () => {
    try{
        await mongoose.connect(MONGODB_URI);
        console.log('MongoDB conectado');

    }catch(error){
        console.error('Error al conectar a MongoDB:', error);
    }
};

conectarDB();

const Jugador = require('./models/Jugador');


// manejar errores
// MIDDLEWARE DE MANEJO DE ERRORES: Captura y procesa errores de MongoDB
app.use((error, req, res, next) => {
    // Si el error es de validación (campos requeridos, tipos incorrectos, etc.)
    if(error.name === 'ValidationError'){
        // Extraer todos los mensajes de error de validación
        const error = Object.values(error.errors).map(err => err.message);
        // Responder con código 400 (Bad Request) y los mensajes de error
        return res.status(400).json({error});
    }
    // Si el error es código 11000 (clave duplicada en MongoDB)
    if(error.code && error.code === 11000){
        // Responder indicando que el nickname ya existe
        return res.status(400).json({error: 'El nickname ya existe'});
    }
    // Para cualquier otro error, responder con código 500 (Error del servidor)
    res.status(500).json({error: 'Error del servidor'});
});

// API
app.get('/jugadores',async (req, res) => {
    try {
        // Extraer parámetros de consulta (query parameters) de la URL
        const { limite, juego, nivel, pais, buscar } = req.query;
        
        // Crear objeto vacío para almacenar los filtros de búsqueda
        let filtro = {};
        
        // Si se proporciona 'juego', agregar filtro con búsqueda insensible a mayúsculas (RegExp con 'i')
        if (juego) filtro.juego = new RegExp(juego, 'i');
        // Si se proporciona 'nivel', agregar filtro exacto
        if (nivel) filtro.nivel = nivel;
        // Si se proporciona 'pais', agregar filtro con búsqueda insensible a mayúsculas
        if (pais) filtro.pais = new RegExp(pais, 'i');
        // Si se proporciona 'buscar', buscar en el campo nickname de forma insensible
        if (buscar) filtro.nickname = new RegExp(buscar, 'i');
        
        // Crear consulta de Mongoose con los filtros aplicados
        let query = Jugador.find(filtro);
        
        // Si se especifica límite, aplicar límite a los resultados
        if (limite) query = query.limit(parseInt(limite));
        
        // Ejecutar la consulta y obtener los jugadores
        const jugadores = await query.exec();
        // Contar el total de documentos que coinciden con los filtros
        const total = await Jugador.countDocuments(filtro);
        
        // Responder con JSON conteniendo el total, cantidad de resultados y los jugadores
        res.json({
            total,
            resultados: jugadores.length,
            jugadores
        });
        
    } catch (error) {
        // Si ocurre un error, registrarlo en consola
        console.error('Error obteniendo jugadores:', error);
        // Responder con código 500 y mensaje de error
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// RUTA GET: Obtener un jugador específico por su ID
// Endpoint: GET /jugador/507f1f77bcf86cd799439011
app.get('/jugador/:id', async (req, res) => {
    try {
        // Extraer el parámetro 'id' de la URL (route parameter)
        const { id } = req.params;
        
        // Validar que el ID tenga el formato correcto de ObjectId de MongoDB
        if (!mongoose.Types.ObjectId.isValid(id)) {
            // Si el ID no es válido, responder con error 400 (Bad Request)
            return res.status(400).json({ error: 'ID no válido' });
        }
        
        // Buscar el jugador en la base de datos usando su ID
        const jugador = await Jugador.findById(id);
        
        // Si no se encuentra el jugador, responder con error 404 (Not Found)
        if (!jugador) {
            return res.status(404).json({ error: 'Jugador no encontrado' });
        }
        
        // Si se encuentra, responder con los datos del jugador en formato JSON
        res.json(jugador);
        
    } catch (error) {
        // Registrar el error en consola
        console.error('Error obteniendo jugador:', error);
        // Responder con código 500 (Internal Server Error)
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

app.post('/jugadores', async (req, res) => {
    try {
        const {nickname, juego, nivel, pais} = req.body;
        const nuevoJugador = new Jugador({
            nickname,
            juego,
            nivel,
            pais
        });

        const jugadorGuardado = await nuevoJugador.save(); 
        res.status(201).json(jugadorGuardado);

    } catch (error) {
        next(error);
    }
});

// RUTA PUT: Actualizar datos de un jugador existente
// Endpoint: PUT /jugador/507f1f77bcf86cd799439011 (enviar datos a actualizar en el body)
app.put('/jugador/:id', async (req, res, next) => {
    try {
        // Extraer el ID del jugador desde los parámetros de la URL
        const { id } = req.params;
        // Extraer los nuevos datos desde el cuerpo de la petición
        const { nickname, juego, nivel, pais } = req.body;
        
        // Validar que el ID sea un ObjectId válido de MongoDB
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID no válido' });
        }
        
        // Buscar el jugador por ID y actualizarlo con los nuevos datos
        const jugadorActualizado = await Jugador.findByIdAndUpdate(
            id, // ID del jugador a actualizar
            { nickname, juego, nivel, pais }, // Nuevos datos
            { new: true, runValidators: true } // Opciones: devolver documento actualizado y ejecutar validaciones
        );
        
        // Si no se encuentra el jugador, responder con error 404
        if (!jugadorActualizado) {
            return res.status(404).json({ error: 'Jugador no encontrado' });
        }
        
        // Responder con mensaje de éxito y los datos actualizados del jugador
        res.json({
            mensaje: 'Información del jugador actualizada exitosamente',
            jugador: jugadorActualizado
        });
        
    } catch (error) {
        // Pasar el error al middleware de manejo de errores
        next(error);
    }
});

// RUTA DELETE: Eliminar un jugador de forma permanente
// Endpoint: DELETE /jugador/507f1f77bcf86cd799439011
app.delete('/jugador/:id', async (req, res) => {
    try {
        // Extraer el ID del jugador desde los parámetros de la URL
        const { id } = req.params;
        
        // Validar que el ID tenga formato válido de ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID no válido' });
        }
        
        // Buscar y eliminar el jugador por su ID
        const jugadorEliminado = await Jugador.findByIdAndDelete(id);
        
        // Si no se encuentra el jugador, responder con error 404
        if (!jugadorEliminado) {
            return res.status(404).json({ error: 'Jugador no encontrado' });
        }
        
        // Contar cuántos jugadores quedan en la base de datos después de la eliminación
        const participantesRestantes = await Jugador.countDocuments();
        
        // Responder con información sobre el jugador eliminado
        res.json({
            mensaje: 'Jugador eliminado permanentemente del torneo',
            jugador: {
                id: jugadorEliminado._id, // ID del jugador eliminado
                nickname: jugadorEliminado.nickname, // Nombre del jugador eliminado
                fechaEliminacion: new Date() // Fecha y hora de eliminación
            },
            participantesRestantes: participantesRestantes // Total de jugadores restantes
        });
        
    } catch (error) {
        // Registrar el error en consola
        console.error('Error eliminando jugador:', error);
        // Responder con código 500 (Internal Server Error)
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});


const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});