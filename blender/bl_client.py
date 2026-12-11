# Sends one python file to the Blender MCP add-on socket (port 9876) and prints what it returns.
# usage: python3 bl_client.py <file.py> [timeout_seconds]
import socket, json, sys, time
path = sys.argv[1]
timeout = float(sys.argv[2]) if len(sys.argv) > 2 else 60.0
code = open(path).read()
msg = json.dumps({"type": "execute_code", "params": {"code": code}}).encode("utf-8")
s = socket.create_connection(("127.0.0.1", 9876), 10)
s.settimeout(timeout)
s.sendall(msg)
buf = b""
t0 = time.time()
while True:
    try:
        d = s.recv(65536)
    except socket.timeout:
        print("CLIENT TIMEOUT after %.0f s; Blender may still be working on it" % timeout)
        break
    if not d:
        break
    buf += d
    try:
        r = json.loads(buf.decode("utf-8"))
    except ValueError:
        continue
    if r.get("status") == "success":
        res = r.get("result", {})
        print(res.get("result", res) if isinstance(res, dict) else res)
    else:
        print("ERROR:", r.get("message", r))
    break
print("[client %.1fs]" % (time.time() - t0))
s.close()
