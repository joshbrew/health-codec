export const bind = (socket) =>
  new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.bind(0, "127.0.0.1", () => resolve(socket.address().port));
  });
export const send = (socket, port, bytes) =>
  new Promise((resolve, reject) =>
    socket.send(bytes, port, "127.0.0.1", (e) => (e ? reject(e) : resolve())),
  );
export const close = (socket) =>
  new Promise((resolve) => {
    try {
      socket.close(resolve);
    } catch {
      resolve();
    }
  });
