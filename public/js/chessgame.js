const socket = io();
const chess = new Chess();
const boardElement = document.querySelector('.chessboard');

let draggedPiece = null;
let sourceSquare = null;
let playerRole = null;

const renderBoard = () => {
    const board = chess.board();l̥
    boardElement.innerHTML = '';
    
    if (playerRole === 'b') boardElement.classList.add('flipped');
    else boardElement.classList.remove('flipped');

    board.forEach((row, rowindex) => {
        row.forEach((square, squareindex) => {
            const squareElement = document.createElement('div');
            squareElement.classList.add('square', (rowindex + squareindex) % 2 === 0 ? 'light' : 'dark');
            
            squareElement.dataset.row = rowindex;
            squareElement.dataset.col = squareindex;

            if (square) {
                const pieceElement = document.createElement('div');
                pieceElement.classList.add('piece', square.color === 'w' ? 'white' : 'black');
                pieceElement.innerText = getPieceUnicode(square);
                
                pieceElement.draggable = (playerRole === square.color && chess.turn() === playerRole && !chess.game_over());

                pieceElement.addEventListener('dragstart', (e) => {
                    if (pieceElement.draggable) {
                        draggedPiece = pieceElement;
                        sourceSquare = { row: rowindex, col: squareindex };
                        e.dataTransfer.setData('text/plain', "");
                    }
                });

                squareElement.appendChild(pieceElement);
            }

            squareElement.addEventListener('dragover', (e) => e.preventDefault());
            squareElement.addEventListener('drop', (e) => {
                e.preventDefault();
                if (draggedPiece && !chess.game_over()) {
                    const targetSquare = {
                        row: parseInt(squareElement.dataset.row),
                        col: parseInt(squareElement.dataset.col),
                    };
                    handleMove(sourceSquare, targetSquare);
                }
            });
            boardElement.appendChild(squareElement);
        });
    });
    updateStatus();
};

const handleMove = (source, target) => {
    const moveData = {
        from: `${String.fromCharCode(97 + source.col)}${8 - source.row}`,
        to: `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
        promotion: 'q'
    };
    const temp = new Chess(chess.fen());
    if (temp.move(moveData)) {
        socket.emit("move", moveData);
    } else {
        Swal.fire({ icon: 'error', title: 'Invalid!', timer: 500, showConfirmButton: false });
    }
};

const updateStatus = () => {
    const statusDiv = document.getElementById('status');
    let turnMsg = chess.turn() === 'w' ? "White's Turn" : "Black's Turn";
    let roleMsg = playerRole === 'w' ? "WHITE" : (playerRole === 'b' ? "BLACK" : "SPECTATOR");
    
    let html = `<b>${roleMsg}</b> | ${turnMsg}`;

    if (chess.in_checkmate()) {
        html = `<span class="mate-text">🏁 CHECKMATE - GAME OVER</span>`;
        boardElement.classList.remove('in-check');
        boardElement.classList.add('checkmate-glow');
    } else if (chess.in_check()) {
        html += ` | <span class="check-text">⚠️ CHECK!</span>`;
        boardElement.classList.add('in-check');
    } else {
        boardElement.classList.remove('in-check');
    }
    statusDiv.innerHTML = html;
};

const getPieceUnicode = (p) => {
    const codes = { p:'♟', r:'♜', n:'♞', b:'♝', q:'♛', k:'♚', P:'♙', R:'♖', N:'♘', B:'♗', Q:'♕', K:'♔' };
    return codes[p.color === 'w' ? p.type.toUpperCase() : p.type.toLowerCase()];
};

socket.on("playerRole", (r) => { playerRole = r; renderBoard(); });
socket.on("spectatorRole", () => { playerRole = null; renderBoard(); });
socket.on("boardState", (fen) => { chess.load(fen); renderBoard(); });
socket.on("move", (m) => { chess.move(m); renderBoard(); });

socket.on("gameOver", (data) => {
    // Board ko checkmate mode mein dikhao
    boardElement.classList.add('checkmate-glow');
    
    Swal.fire({
        title: data.title,
        text: data.message,
        icon: 'warning',
        confirmButtonText: 'Restart Game',
        background: '#0f172a',
        color: '#fff',
        confirmButtonColor: '#10b981',
        showClass: { popup: 'animate__animated animate__zoomIn' }
    }).then(() => {
        location.reload();
    });
});

renderBoard();