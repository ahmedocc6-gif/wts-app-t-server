const WebSocket = require("ws");

const PORT = process.env.PORT || 8080;
const APP_PASS = process.env.APP_PASS;

const wss = new WebSocket.Server({ port: PORT });

console.log(`WTS APP T WebSocket server running on port ${PORT}`);

wss.on("connection", (ws) => {
  ws.userId = null;
  ws.room = "default";
  ws.isAuthed = false;

  ws.on("message", (rawData) => {
    let data;
    try {
      data = JSON.parse(rawData.toString());
    } catch {
      return;
    }

    const isAuthMsg =
      data.type === "auth" || data.type === "register" || data.type === "join";

    if (isAuthMsg) {
      if (!APP_PASS || data.pass !== APP_PASS) {
        ws.send(
          JSON.stringify({ type: "auth", status: "error", error: "Invalid passcode" })
        );
        ws.close(4001, "Unauthorized");
        return;
      }

      ws.userId = data.userId || data.phone || data.from || ws.userId;
      ws.room = data.room || "default";
      ws.isAuthed = true;

      ws.send(
        JSON.stringify({ type: "registered", status: "ok", userId: ws.userId })
      );
      return;
    }

    if (!ws.isAuthed) {
      ws.close(4001, "Unauthorized");
      return;
    }

    const targetId = data.to || data.target || data.peerId;

    wss.clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) return;
      if (!client.isAuthed) return;
      if (client.room !== ws.room) return;

      if (targetId) {
        if (client.userId === targetId || client === ws) {
          client.send(JSON.stringify(data));
        }
      } else if (client !== ws) {
        client.send(JSON.stringify(data));
      }
    });
  });
});
