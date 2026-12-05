#!/usr/bin/python3.12
# Browser WebKitGTK minimo per WebDriver (lo avvia WebKitWebDriver con --automation): una finestra senza barre, larga
# quanto si chiede (WK_W x WK_H), con lo user agent dell'iPhone (WK_UA) e il tema scuro se WK_DARK=1.
# Serve python3.12 di sistema (PyGObject: python3-gi, gir1.2-webkit2-4.1).
import sys, os
import gi
gi.require_version('WebKit2', '4.1'); gi.require_version('Gtk', '3.0')
from gi.repository import WebKit2, Gtk
UA = os.environ.get('WK_UA', '')
W = int(os.environ.get('WK_W', '320')); H = int(os.environ.get('WK_H', '568'))
Gtk.init(sys.argv)
Gtk.Settings.get_default().set_property('gtk-application-prefer-dark-theme', os.environ.get('WK_DARK') == '1')
ctx = WebKit2.WebContext.get_default()
ctx.set_automation_allowed(True)
wins = []
def new_view(session):
    v = WebKit2.WebView(web_context=ctx, is_controlled_by_automation=True)
    s = v.get_settings()
    if UA: s.set_user_agent(UA)
    s.set_enable_write_console_messages_to_stdout(True)
    w = Gtk.Window(); w.set_default_size(W, H); w.add(v); w.show_all()
    v.connect('close', lambda *_: w.destroy())
    w.connect('destroy', lambda *_: (wins.remove(w) if w in wins else None, (Gtk.main_quit() if not wins else None)))
    wins.append(w)
    return v
def on_auto(c, session):
    info = WebKit2.ApplicationInfo(); info.set_name('MiniBrowser'); info.set_version(1, 0, 0)
    session.set_application_info(info)
    session.connect('create-web-view', new_view)
ctx.connect('automation-started', on_auto)
Gtk.main()
