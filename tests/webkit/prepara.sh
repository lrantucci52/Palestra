#!/bin/bash
# Prepara il vero motore di Safari (WebKitGTK) nel container, per tests/webkit/t_webkit.py. Circa 2 minuti, una volta
# per sessione. Serve: apt (archivio Ubuntu raggiungibile), pip (selenium).
set -e
apt-get update -q >/dev/null
apt-get install -y -q webkit2gtk-driver xvfb locales python3-gi gir1.2-webkit2-4.1 gir1.2-gtk-3.0 >/dev/null
grep -q '^it_IT.UTF-8' /etc/locale.gen 2>/dev/null || echo 'it_IT.UTF-8 UTF-8' >> /etc/locale.gen
locale-gen it_IT.UTF-8 >/dev/null
python3 -m pip install -q selenium 2>/dev/null || pip install -q selenium
echo "WebKit pronto: $(dpkg -l libwebkit2gtk-4.1-0 | tail -1 | awk '{print $3}')"
