// Finds the address that a phone on the same Wi-Fi uses to reach this PC.
import { createSocket } from "node:dgram";
import { networkInterfaces } from "node:os";

const home = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

/** The address this PC uses for the internet. Connecting a UDP socket sends nothing. */
function mainAddress() {
  return new Promise((resolve) => {
    const socket = createSocket("udp4");
    const finish = (address) => {
      socket.close();
      resolve(address);
    };
    socket.once("error", () => finish(null));
    socket.connect(53, "8.8.8.8", () => finish(socket.address().address));
  });
}

/** The most likely address first. Others can belong to programs such as VirtualBox or WSL. */
export async function homeAddresses(interfaces = networkInterfaces(), main = undefined) {
  const best = main === undefined ? await mainAddress() : main;
  return Object.values(interfaces)
    .flat()
    .filter(({ family, internal, address }) => family === "IPv4" && !internal && home.test(address))
    .map(({ address }) => address)
    .sort((a, b) => (b === best) - (a === best))
    .map((address) => `${address}:8000`);
}
