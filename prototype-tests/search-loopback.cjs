const net = require("node:net");

const connect = net.Socket.prototype.connect;
const allowedPorts = new Set(process.env.PROTOTYPE_ALLOWED_PORTS.split(",").map(Number));

net.Socket.prototype.connect = function (...args) {
    const [target, host] = Array.isArray(args[0]) ? args[0] : args;
    const options = typeof target === "object" ? target : { port: target, host };
    if (options.host !== "127.0.0.1" || !allowedPorts.has(Number(options.port))) {
        throw new Error("Outbound socket blocked in the local search prototype");
    }
    return connect.apply(this, args);
};
