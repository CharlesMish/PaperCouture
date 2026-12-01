"""Check address scope and the occupied-port guard without opening a real server."""
import contextlib
import errno
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("workshop_launcher", Path(__file__).parent / "doll-workshop" / "Play.py")
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


class LauncherTest(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.root = Path(self.folder.name)
        (self.root / "workshop").mkdir()
        (self.root / "workshop" / "index.html").write_text("new workshop")

    def test_default_and_wifi_bindings(self):
        for arguments, host in [([], "127.0.0.1"), (["--wifi"], "0.0.0.0")]:
            with self.subTest(arguments=arguments):
                output = io.StringIO()
                with patch.object(launcher, "__file__", str(self.root / "Play.py")), \
                     patch.object(launcher.sys, "argv", ["Play.py", *arguments]), \
                     patch.object(launcher, "WorkshopServer") as server, \
                     patch.object(launcher.webbrowser, "open") as browser, \
                     patch.object(launcher, "local_addresses", return_value=["192.168.1.7"]) as addresses, \
                     contextlib.redirect_stdout(output):
                    launcher.main()
                    self.assertEqual(addresses.call_count, int(bool(arguments)))
                    self.assertEqual(server.call_args.args[0], (host, 8734))
                    self.assertEqual(server.call_args.args[1].keywords["directory"], str(self.root / "workshop"))
                    self.assertTrue(browser.call_args.args[0].startswith("http://127.0.0.1:8734/?build="))
                    self.assertEqual("http://192.168.1.7:8734/" in output.getvalue(), bool(arguments))
                    server.return_value.__enter__.return_value.serve_forever.assert_not_called()
                    server.return_value.serve_forever.assert_called_once()

    def test_route_address_when_hostname_has_only_loopback(self):
        with patch.object(launcher.socket, "socket") as socket, \
             patch.object(launcher.socket, "getaddrinfo", return_value=[(2, 1, 6, "", ("127.0.0.1", 8734))]):
            route = socket.return_value.__enter__.return_value
            route.getsockname.return_value = ("192.168.4.12", 49152)
            self.assertEqual(launcher.local_addresses(), ["192.168.4.12"])
            route.connect.assert_called_once_with(("192.168.0.1", 9))
            route.send.assert_not_called()
            route.sendto.assert_not_called()
            socket.return_value.__exit__.assert_called_once()

    def test_offline_address_lookup_is_optional(self):
        with patch.object(launcher.socket, "socket", side_effect=OSError("offline")), \
             patch.object(launcher.socket, "getaddrinfo", side_effect=OSError("hostname unavailable")):
            self.assertEqual(launcher.local_addresses(), [])

    def test_occupied_port_never_opens_an_old_copy(self):
        with patch.object(launcher, "__file__", str(self.root / "Play.py")), \
             patch.object(launcher.sys, "argv", ["Play.py"]), \
             patch.object(launcher.sys, "stdin", None), \
             patch.object(launcher, "WorkshopServer", side_effect=OSError(errno.EADDRINUSE, "occupied")), \
             patch.object(launcher.webbrowser, "open") as browser, contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaisesRegex(SystemExit, "port is free"):
                launcher.main()
            browser.assert_not_called()


if __name__ == "__main__":
    unittest.main()
