const ip = prompt("Enter the server's ip\n\nNeeds to be:\nwss://adress:port");
const uname = prompt("Enter your username");

const realname = "Sushis IRC";

let currentChannel = "";

const input = document.getElementById("input");
const chat = document.getElementById("chat");
const send = document.getElementById("send");
const bar = document.getElementById("bar");

const socket = new WebSocket(ip);

send.onclick = function(){
    const text = input.value.trim();
    if (!text) return;

    input.value = "";

    if (text.startsWith("/")) {
        const parts = text.slice(1).split(" ");
        const command = parts[0].toLowerCase();
        const args = parts.slice(1);

        switch(command) {
            case "join":
                if (!args[0]) {
                    chat.innerHTML += "<p id=\"error\">Usage: /join #channel</p>";
                    return;
                }
                currentChannel = args[0];
                socket.send(`JOIN ${currentChannel}`);
                chat.innerHTML += `<p id="log">Joined ${currentChannel}</p>`;
                bar.innerHTML = `Sushi's IRC - ${currentChannel}@${ip}`;
                break;
            case "list":
                socket.send("LIST");
        }
    } else {
        if (!currentChannel) {
            chat.innerHTML += "<p id=\"error\">No channel joined. Use /join #channel first.</p>";
            return;
        }
        socket.send(`PRIVMSG ${currentChannel} :${text}`);
        chat.innerHTML += `<p id="you">&lt;${uname}&gt; ${text}</p>`;
    }

    chat.scrollTop = chat.scrollHeight;
};

bar.innerHTML = `Sushi's IRC - ${currentChannel}@${ip}`;

socket.addEventListener("open", (event) => {
    chat.innerHTML += "<p id=\"log\">Connected!</p>";

    socket.send(`NICK ${uname}`);
    socket.send(`USER ${uname} 0 * :${realname}`);
    socket.send(`JOIN ${currentChannel}`);
});

socket.addEventListener("message", (event) => {
    const msg = event.data;
    
    console.log("Server:", msg);

    if (msg.includes(" 322 ")) {
        const parts = msg.split(" ");
        const channel = parts[3];
        const users = parts[4];
        const topicIndex = msg.indexOf(" :");
        const topic = msg.slice(topicIndex + 2);

        chat.innerHTML += `<p id="log">${channel} (${users} users): ${topic}</p>`;
    }

    if (msg.startsWith(":")) {
        const parts = msg.split(" ");

        if (msg.includes(" 323 ")) {
            chat.innerHTML += "<p id=\"log\">End of channel list</p>";
        }

        if (msg.includes(" 403 ")) {
            chat.innerHTML += `<p id="error">Channel not found: ${channel}</p>`;
        }

        if (msg.includes(" 433 ")) {
            const nick = parts[3];
            chat.innerHTML += `<p id="error">Nickname already in use: ${nick}</p>`;
        }

        if (msg.includes(" 401 ")) {
            const target = parts[3];
            chat.innerHTML += `<p id="error">User not found: ${target}</p>`;
        }

        if (msg.includes(" 421 ")) {
            const unkcommand = parts[3];
            const desc = msg.substring(msg.indexOf(unkcommand) + unkcommand.length).trim();
            chat.innerHTML += `<p id="error">${unkcommand} - ${desc}</p>`;
        }

        if (msg.includes(" 372 ")) {
            const motd = msg.split(":-")[1]?.trim() || "";
            chat.innerHTML += `<p id="log">${motd}</p>`;
        }
    }
    
    if (msg.includes("PRIVMSG")) {
        const prefixEnd = msg.indexOf(" ");
        const prefix = msg.slice(1, prefixEnd);
        const nick = prefix.split("!")[0];
        const textIndex = msg.indexOf(" :");
        const text = msg.slice(textIndex + 2);

        chat.innerHTML += `<p id="message">&lt;${nick}&gt; ${text}</p>`;
    } else if (msg.startsWith("PING")) {
        const server = msg.split(" ")[1];
        socket.send(`PONG ${server}`);
    }

    chat.scrollTop = chat.scrollHeight;
});
