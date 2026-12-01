# Trying Astrelle on a Mac or Windows

Astrelle's own builds are for Linux for now. On a Mac or Windows you can try it as a test: this kit
puts Astrelle's interface into **Firefox ESR**, the long-term Firefox that Astrelle is built on. It
still says "Firefox" and has Firefox's icon, but everything else (the sidebar, workspaces, Veil, Sip,
the look) is Astrelle's. It doesn't update itself: download the kit again for a newer Astrelle.

1. **Install Firefox ESR** from [mozilla.org/firefox/enterprise](https://www.mozilla.org/firefox/enterprise/)
   (the version Astrelle is on: 153). On Windows, if you already use the normal Firefox, choose a
   different folder for ESR when installing, or it replaces it.
2. **Download Astrelle:** on [its GitHub page](https://github.com/OsamaFoda/astrelle), Code →
   Download ZIP, and unzip it.
3. **Run the kit**, from the unzipped folder:
   - **Mac:** in Terminal, `cd` into the folder, then `bash kit/install-mac.sh`
   - **Windows:** open PowerShell as administrator, `cd` into the folder, then
     `powershell -ExecutionPolicy Bypass -File kit\install-windows.ps1`
4. **Open Firefox ESR.** Astrelle's welcome page greets you.

To go back to plain Firefox, run the same line with `--remove` (Mac) or `-Remove` (Windows).

Something looks wrong or breaks? That's what this test is for: tell Osama what you saw (a screenshot
helps), and which computer it was.
