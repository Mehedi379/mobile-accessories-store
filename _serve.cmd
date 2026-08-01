@echo off
cd /d "C:\Users\MEHEDI HASAN\Downloads\New folder (8)"
python -c "import http.server,socketserver,os; os.chdir('.'); httpd=socketserver.TCPServer(('',8793),http.server.SimpleHTTPRequestHandler); httpd.serve_forever()"
