# Check the existing trailer and extract the original gameplay PNGs unchanged.
# The video, archive and source project stay in the local output directory.
$ErrorActionPreference = 'Stop'
$output = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../output'))
$master = Join-Path $output 'Kitewake-Gameplay-Trailer.mp4'
$extras = Join-Path $output 'Kitewake-Trailer-Extras.zip'
$dest = Join-Path $output 'store-art/screenshots'
$shots = @(
    '01 Bellwind Bay', '02 Neon Overdrive', '03 Cinderfall Caldera', '04 Frostbell Pass',
    '05 Little-Big Picnic', '06 Moonlit Manor', '07 Coral Cathedral', '08 Dragon Crown'
)
foreach ($file in $master, $extras) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
        throw "Missing local media file $file. Restore the private trailer exports before staging."
    }
}
$probe = ffprobe -v error -show_streams -of json $master
if ($LASTEXITCODE -ne 0) { throw "Cannot read $master" }
$streams = ($probe | ConvertFrom-Json).streams
$video = $streams | Where-Object codec_type -eq 'video' | Select-Object -First 1
$audio = $streams | Where-Object codec_type -eq 'audio' | Select-Object -First 1
if ($video.codec_name -ne 'h264' -or $video.width -ne 1920 -or $video.height -ne 1080 -or
    $video.avg_frame_rate -ne '60/1' -or [long]$video.bit_rate -lt 5000000 -or
    $audio.codec_name -ne 'aac' -or $audio.channels -ne 2 -or $audio.sample_rate -ne '48000') {
    throw 'Unexpected trailer format. Check the 1080p60 master and the Steam trailer specifications.'
}
$zip = [System.IO.Compression.ZipFile]::OpenRead($extras)
try {
    $screens = foreach ($shot in $shots) {
        $entry = $zip.GetEntry("Gameplay/$shot.png")
        if ($null -eq $entry -or $entry.Length -lt 24 -or $entry.Length -gt 16MB) {
            throw "Missing or unexpected gameplay image for $shot"
        }
        $reader = [System.IO.BinaryReader]::new($entry.Open())
        try {
            $png = $reader.ReadBytes([int]$entry.Length)
            if ($png.Length -ne $entry.Length -or
                [BitConverter]::ToString($png, 0, 24) -ne '89-50-4E-47-0D-0A-1A-0A-00-00-00-0D-49-48-44-52-00-00-07-80-00-00-04-38') {
                throw "Expected a 1920x1080 PNG for $shot"
            }
            [PSCustomObject]@{ File = Join-Path $dest "$shot.png"; Bytes = $png }
        } finally { $reader.Dispose() }
    }
} finally { $zip.Dispose() }
[void][System.IO.Directory]::CreateDirectory($dest)
foreach ($shot in $screens) {
    [System.IO.File]::WriteAllBytes($shot.File, $shot.Bytes)
}
Write-Output "Ready for review: $($screens.Count) full-window gameplay screenshots in $dest"
Write-Output "Trailer: $master ($($video.duration) seconds, H.264, 1080p60, AAC stereo)"
Get-FileHash -LiteralPath $master, $extras -Algorithm SHA256 | Format-List Path, Hash
