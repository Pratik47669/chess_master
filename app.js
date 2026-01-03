const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app); 
const { Server } = require('socket.io');
const io = new Server(server);
const { Chess } = require('chess.js');
const path = require('path');

const chess = new Chess();
let players = {};

app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.render('index', { title: "Chess Master Pro" });
});

io.on('connection', function(uniquesocket) {
     console.log('connected');

    if (!players.white) {
        players.white = uniquesocket.id;
        uniquesocket.emit("playerRole", "w");
    } else if (!players.black) {
        players.black = uniquesocket.id;
        uniquesocket.emit("playerRole", "b");
    } else {
        uniquesocket.emit("spectatorRole");
    }

    uniquesocket.on("disconnect", function() {
        if (uniquesocket.id === players.white) {
            delete players.white;
        }
        else if (uniquesocket.id === players.black) {
            delete players.black;
        }
    });

    uniquesocket.on('move', function(move) {
        try {
            if (chess.turn() === 'w' && uniquesocket.id !== players.white) return;
            if (chess.turn() === 'b' && uniquesocket.id !== players.black) return;

            const result = chess.move(move);
            
            if (result) {
                io.emit("move", move);
                io.emit("boardState", chess.fen());
                
                if (chess.game_over()) {
                    let resultTitle = "";
                    let resultText = "";
                    if (chess.in_checkmate()) {
                        const winner = chess.turn() === 'w' ? 'Black' : 'White';
                        resultTitle = "CHECKMATE! 🏁";
                        resultText = `Khel Khatam! ${winner.toUpperCase()} ne baazi maar li!`;
                    } else {
                        resultTitle = "GAME DRAW! 🤝";
                        resultText = "Match barabari par raha.";
                    }
                    io.emit("gameOver", { title: resultTitle, message: resultText });
                }
            } else {
                uniquesocket.emit("InvalidMove", move);
            }
        } catch (err) {
            uniquesocket.emit("InvalidMove", move);
        }
    });
});

server.listen(3000, () => console.log('Server running on port 3000'));