const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

let users = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  users[socket.id] = { x: 200, y: 200 };

  socket.emit("currentUsers", users);

  socket.on("move", (pos) => {
    users[socket.id] = pos;
    io.emit("updateUsers", users);
  });

  socket.on("disconnect", () => {
    delete users[socket.id];
    io.emit("updateUsers", users);
  });
});

server.listen(3000, () => console.log("Server running"));