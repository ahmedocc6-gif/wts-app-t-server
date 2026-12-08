const WebSocket = require("ws");

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

console.log(`WTS APP T WebSocket server running on port ${PORT}`);

wss.on("connection", (ws) => {
  ws.userId = null;
  ws.room = "default";

  ws.on("message", (rawData) => {
    let data;
    try {
      data = JSON.parse(rawData.toString());
    } catch {
      return;
    }

    // تسجيل هوية المستخدم والغرفة عند الدخول
    if (data.type === "auth" || data.type === "register" || data.type === "join") {
      ws.userId = data.userId || data.phone || data.from || ws.userId;
      ws.room = data.room || "default";
      ws.send(JSON.stringify({ type: "registered", status: "ok", userId: ws.userId }));
      return;
    }

    const targetId = data.to || data.target || data.peerId;

    wss.clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) return;
      if (client.room !== ws.room) return;

      // لو الرسالة موجهة لشخص معين برقم أو ID
      if (targetId) {
        if (client.userId === targetId || client === ws) {
          client.send(JSON.stringify(data));
        }
      } else {
        // بث الرسالة لباقي المتصلين في نفس الغرفة
        if (client !== ws) {
          client.send(JSON.stringify(data));
        }
      }
    });
  });

  ws.on("close", () => {
    // تنظيف تلقائي عند فصل الاتصال
  });
});
{
  "name": "wts-app-t-socket",
  "version": "1.0.0",
  "description": "WebSocket relay server for WTS APP T",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "ws": "^8.18.0"
  }
}
