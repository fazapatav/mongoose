const mongoose = require('mongoose');

const jugadorSchema = new mongoose.Schema({
    nickname:{
        type: String,
        required: true,
        unique: true,
        trim : true,
        minlength: 5,
        maxlength: 30
    },
    juego:{
        type:String,
        required:true,
        enum: {
            values: ['LoL', 'Dota2', 'CSGO', 'OW', 'Fortnite','Minecraft','State of decay 2','Zelda','DayZ'],
            message: '{VALUE} no es un juego permitido'
        }
    },
    nivel:{
        type:String,
        required: true,
        enum:{
            values:['Amateur','SemiPro','Pro'],
            message: '{VALUE} no es un nivel permitido'
        }
    },
    pais:{
        type:String,
        required:true,
        trim:true,
    }
});

module.exports= mongoose.model('Jugador', jugadorSchema);