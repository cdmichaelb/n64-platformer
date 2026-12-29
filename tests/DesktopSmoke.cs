using System;
using System.IO;
using System.Threading.Tasks;
using System.Windows;

sealed partial class Kitewake {
    static void Fail(string message) { Console.Error.WriteLine(message); }

    async Task Until(string expression) {
        for (int i=0; i<260; ++i) {
            if (await web.ExecuteScriptAsync("Boolean(" + expression + ")") == "true") return;
            await Task.Delay(100);
        }
        throw new Exception("Timed out: "+expression+" "+await web.ExecuteScriptAsync(
            "[location.href,document.body?.dataset.mode,document.querySelector('#loading')?.innerText,!!window.kitewakeDesktop]"));
    }

    async Task Smoke() {
        web.IsMuted = true;
        await Until("['intro','title'].includes(document.body.dataset.mode)");
        await web.ExecuteScriptAsync("document.querySelector('#skipIntro').click()");
        await Until("document.body.dataset.mode === 'title'");
        await web.ExecuteScriptAsync("document.querySelector('#titleSettings').click();document.querySelector('#graphicsTab').click();document.querySelector('#displayFullscreen').click()");
        await Until("window.kitewakeDesktop.fullscreen");
        if (!fullscreen || WindowStyle != WindowStyle.None || File.ReadAllLines(DisplayFile)[0] != "fullscreen")
            throw new Exception("Borderless failed");
        await web.ExecuteScriptAsync("document.querySelector('#displayWindowed').click();document.querySelector('#resolutionLow').click()");
        await Until("!window.kitewakeDesktop.fullscreen");
        if (fullscreen || WindowStyle != WindowStyle.SingleBorderWindow || File.ReadAllLines(DisplayFile)[0] != "windowed")
            throw new Exception("Window restore failed");
        string dir = Path.Combine(root, "Profiles", "guest");
        string primary = Path.Combine(dir,"progress.json");
        if (!File.Exists(primary) || !File.Exists(Path.Combine(dir,"backup.json")) ||
            !File.ReadAllText(Path.Combine(dir,"settings.json")).Contains("low") ||
            File.ReadAllText(primary).Contains("graphics")) throw new Exception("Profile split failed");
        // A real file lock must surface as an error in the renderer. Retry
        // after releasing it without losing the session to a false conflict.
        string settings = Path.Combine(dir,"settings.json");
        using (var locked = File.Open(settings,FileMode.Open,FileAccess.Read,FileShare.Read)) {
            await web.ExecuteScriptAsync("document.querySelector('#resolutionHigh').click()");
            await Until("document.querySelector('#saveStatus').dataset.status==='unavailable'");
            if (!File.ReadAllText(settings).Contains("low")) throw new Exception("Replaced a locked file");
        }
        await web.ExecuteScriptAsync("document.querySelector('#resolutionAuto').click()");
        await Until("document.querySelector('#saveStatus').dataset.status==='ok'");
        if (!File.ReadAllText(settings).Contains("auto")) throw new Exception("Retry failed");
        await web.ExecuteScriptAsync("document.querySelector('#resolutionLow').click()");
        await web.ExecuteScriptAsync("document.querySelector('#resume').click();document.querySelector('#startGame').click()");
        await Until("document.body.dataset.mode === 'map'");
        await web.ExecuteScriptAsync("document.querySelector('#playStage').click()");
        await Until("document.body.dataset.mode === 'run'");
        Signal("suspend");
        await Until("document.body.dataset.mode === 'paused'");
        Signal("resume");
        string before = File.ReadAllText(primary);
        File.WriteAllText(primary,"broken");
        web.Reload();
        await Until("document.body.dataset.mode === 'title' && document.querySelector('#resolutionLow').getAttribute('aria-pressed')==='true'");
        if (File.ReadAllText(primary) != before) throw new Exception("Failed to restore damaged file");
        if (!ready) throw new Exception("Window close handler was not registered");
        Console.WriteLine("Passed WebView2 startup, display modes, file saves, locked-file retry, map, run, suspension, reload and recovery.");
        Close();
    }
}
