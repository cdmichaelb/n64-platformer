using System;
using System.IO;
using System.Threading;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Threading;
using System.Windows.Media;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using Microsoft.Win32;

sealed partial class Kitewake : Window {
    const string origin = "https://kitewake.local";
    const string game = origin + "/index.html";
    readonly WebView2 browser = new WebView2();
    readonly DispatcherTimer timer = new DispatcherTimer();
    readonly DispatcherTimer closeTimeout = new DispatcherTimer();
    readonly string root;
    readonly ulong account;
    bool fullscreen, sleeping, overlay, closing, wasMaximized, ready;
    Rect windowed;
    CoreWebView2 web;
    string DisplayFile { get { return Path.Combine(root, "display.txt"); } }

    [STAThread]
    static int Main() {
        bool first;
        using (var mutex = new Mutex(true, "Local\\Kitewake" + BuildSuffix, out first)) {
            if (!first) return 1;
            var path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Kitewake");
#if SMOKE
            path = Path.Combine(Path.GetTempPath(), "Kitewake-" + Guid.NewGuid().ToString("N"));
#endif
            var app = new Application();
            try { return app.Run(new Kitewake(path, Steam.Start())); }
            catch (Exception error) { Fail(error.Message); return 1; }
            finally { Steam.Stop(); }
        }
    }
#if SMOKE
    const string BuildSuffix = "Smoke";
#else
    const string BuildSuffix = "";
    static void Fail(string message) { MessageBox.Show(message, "Kitewake", MessageBoxButton.OK, MessageBoxImage.Error); }
#endif
    Kitewake(string path, ulong steamId) {
        root = path;
        account = steamId;
        Title = "Kitewake";
        WindowStartupLocation = WindowStartupLocation.CenterScreen;
        Background = new SolidColorBrush(Color.FromRgb(17,51,81));
        MinWidth = 640;
        MinHeight = 400;
        var area = SystemParameters.WorkArea;
        Width = Math.Min(area.Width, 1280);
        Height = Math.Min(area.Height, 760);
        bool startFull = Environment.GetEnvironmentVariable("SteamDeck") == "1";
        try {
            string[] display = File.ReadAllLines(DisplayFile);
            int w,h;
            if (display.Length == 3 && Int32.TryParse(display[1], out w) && Int32.TryParse(display[2], out h)) {
                Width = Math.Min(area.Width, Math.Max(MinWidth,w));
                Height = Math.Min(area.Height, Math.Max(MinHeight,h));
                startFull = display[0] == "fullscreen";
            }
        } catch (IOException) {} catch (UnauthorizedAccessException) {}
        Content = browser;
#if SMOKE
        ShowActivated = false;
        Opacity = 0;
        ShowInTaskbar = false;
        WindowStartupLocation = WindowStartupLocation.Manual;
        Left = -16000;
        Top = 0;
#endif
        Loaded += async delegate {
            try {
                if (startFull) SetDisplay(true);
                Directory.CreateDirectory(root);
                var options = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required");
                var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(root,"WebView"), options);
                await browser.EnsureCoreWebView2Async(env);
                if (closing) return;
                web = browser.CoreWebView2;
                Configure();
                web.Navigate(game);
                browser.Focus();
#if SMOKE
                await Smoke();
#endif
            } catch (Exception error) {
                Fail("Could not start Kitewake. Check the WebView2 Runtime and game files.\n" + error);
                Application.Current.Shutdown(1);
            }
        };
        closeTimeout.Interval = TimeSpan.FromSeconds(5);
        closeTimeout.Tick += delegate { ConfirmClose(); };
        Closing += (sender,e) => {
            if (ready && !closing) {
                e.Cancel = true;
                if (!closeTimeout.IsEnabled) {
                    closeTimeout.Start();
                    Signal("closing");
                }
                return;
            }
            closing = true;
            timer.Stop();
            closeTimeout.Stop();
            SystemEvents.PowerModeChanged -= PowerChanged;
            SystemEvents.DisplaySettingsChanged -= DisplayChanged;
            RememberDisplay();
        };
        Closed += delegate { browser.Dispose(); };
    }

    void ConfirmClose() {
        if (!closeTimeout.IsEnabled || closing) return;
        closeTimeout.Stop();
#if SMOKE
        Fail("No successful save on window close.");
        closing = true;
        Application.Current.Shutdown(1);
#else
        if (MessageBox.Show(this, "Progress could not be saved. Quit and lose unsaved changes?",
                "Kitewake", MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No) == MessageBoxResult.Yes) {
            closing = true;
            Close();
        } else Signal(overlay || sleeping ? "suspend" : "resume");
#endif
    }

    void Configure() {
        web.Settings.AreDefaultContextMenusEnabled = false;
        web.Settings.AreDevToolsEnabled = false;
        web.Settings.AreBrowserAcceleratorKeysEnabled = false;
        web.Settings.IsZoomControlEnabled = false;
        web.Settings.IsStatusBarEnabled = false;
        web.Settings.IsPinchZoomEnabled = false;
        browser.AllowExternalDrop = false;
        web.SetVirtualHostNameToFolderMapping("kitewake.local", Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "game"),
            CoreWebView2HostResourceAccessKind.Deny);
        web.NavigationStarting += (s,e) => { e.Cancel = e.Uri != game; if (!e.Cancel) ready = false; };
        web.FrameNavigationStarting += (s,e) => { e.Cancel = true; };
        web.NewWindowRequested += (s,e) => { e.Handled = true; };
        web.PermissionRequested += (s,e) => { e.State = CoreWebView2PermissionState.Deny; };
        web.DownloadStarting += (s,e) => { e.Cancel = true; };
        web.AddHostObjectToScript("kitewake", new ProfileFiles(root, account, Steam.Enabled, () => fullscreen));
        web.WebMessageReceived += (s,e) => {
            if (e.Source != game || closing) return;
            string command;
            try { command = e.TryGetWebMessageAsString(); } catch (ArgumentException) { return; }
            if (command == "ready") {
                ready = true;
                if (overlay || sleeping) Signal("suspend");
            }
            else if (command == "quit") {
                closing = true;
                Dispatcher.BeginInvoke(new Action(Close));
            }
            else if (command == "unsaved") Dispatcher.BeginInvoke(new Action(ConfirmClose));
            else if (command == "fullscreen" || command == "windowed") SetDisplay(command == "fullscreen");
            else if (command.StartsWith("earned:",StringComparison.Ordinal)) Steam.Queue(command.Substring(7));
        };
        SystemEvents.PowerModeChanged += PowerChanged;
        SystemEvents.DisplaySettingsChanged += DisplayChanged;
        if (account != 0) {
            timer.Interval = TimeSpan.FromMilliseconds(50);
            timer.Tick += delegate {
                int state = Steam.Tick();
                if (state < 0) {
                    timer.Stop();
                    Signal("suspend");
                    Fail("Steam account changed. Restart Kitewake to load the active player's save.");
                    closing = true;
                    Close();
                } else if ((state == 1) != overlay) {
                    overlay = state == 1;
                    Signal(overlay || sleeping ? "suspend" : "resume");
                }
            };
            timer.Start();
        }
    }
    void DisplayChanged(object sender, EventArgs e) {
        Dispatcher.BeginInvoke(new Action(() => {
            if (!closing && fullscreen) FitScreen();
        }));
    }
    void FitScreen() {
        var screen = System.Windows.Forms.Screen.FromHandle(new WindowInteropHelper(this).Handle);
        var bounds = new MatrixTransform(PresentationSource.FromVisual(this).CompositionTarget.TransformFromDevice)
            .TransformBounds(new Rect(screen.Bounds.X, screen.Bounds.Y, screen.Bounds.Width, screen.Bounds.Height));
        Left = bounds.Left; Top = bounds.Top; Width = bounds.Width; Height = bounds.Height;
    }
    void Signal(string message) {
        if (!closing && web != null && web.Source == game) web.PostWebMessageAsString(message);
    }
    void PowerChanged(object sender, PowerModeChangedEventArgs e) {
        if (e.Mode == PowerModes.StatusChange) return;
        Dispatcher.BeginInvoke(new Action(() => {
            sleeping = e.Mode == PowerModes.Suspend;
            Signal(overlay || sleeping ? "suspend" : "resume");
        }));
    }
    void SetDisplay(bool enter) {
        if (enter != fullscreen) {
            fullscreen = enter;
            if (enter) {
                wasMaximized = WindowState == WindowState.Maximized;
                windowed = RestoreBounds;
                WindowState = WindowState.Normal;
                WindowStyle = WindowStyle.None;
                ResizeMode = ResizeMode.NoResize;
                FitScreen();
            } else {
                WindowStyle = WindowStyle.SingleBorderWindow;
                ResizeMode = ResizeMode.CanResize;
                Left = windowed.Left; Top = windowed.Top; Width = windowed.Width; Height = windowed.Height;
                if (wasMaximized) WindowState = WindowState.Maximized;
            }
            RememberDisplay();
        }
        Signal(fullscreen ? "fullscreen" : "windowed");
    }
    void RememberDisplay() {
        Rect size = fullscreen ? windowed : RestoreBounds;
        if (size.IsEmpty) return;
        try {
            ProfileFiles.AtomicWrite(DisplayFile, (fullscreen ? "fullscreen" : "windowed") +
                "\n" + (int)size.Width + "\n" + (int)size.Height);
        } catch (IOException) {} catch (UnauthorizedAccessException) {}
    }
}
