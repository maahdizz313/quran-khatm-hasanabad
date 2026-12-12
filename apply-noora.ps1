$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# 1. تغییر نام اپلیکیشن به "نورا" در DesktopNav.tsx
$desktopNavPath = "$PWD\components\DesktopNav.tsx"
if (Test-Path $desktopNavPath) {
  $dn = [System.IO.File]::ReadAllText($desktopNavPath)
  $dn = $dn.Replace("آیه به آیه تا آسمان", "نورا")
  [System.IO.File]::WriteAllText($desktopNavPath, $dn, $utf8NoBom)
}

# 2. تغییر نام هدر اپلیکیشن به "نورا" در app/page.tsx (با حفظ نام ختم "آیه به آیه تا آسمان")
$homePath = "$PWD\app\page.tsx"
if (Test-Path $homePath) {
  $hp = [System.IO.File]::ReadAllText($homePath)
  $hp = $hp.Replace('<div className="text-sm lg:text-lg font-black text-white">
                آیه به آیه تا آسمان
              </div>', '<div className="text-sm lg:text-lg font-black text-white">
                نورا
              </div>')
  $hp = $hp.Replace('<h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  ختم همگانی قرآن کریم
                </h1>', '<h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  آیه به آیه تا آسمان
                </h1>')
  [System.IO.File]::WriteAllText($homePath, $hp, $utf8NoBom)
}

# 3. به‌روزرسانی عنوان تب مرورگر (layout.tsx) و مانیفست نصب PWA
$layoutPath = "$PWD\app\layout.tsx"
if (Test-Path $layoutPath) {
  $ly = [System.IO.File]::ReadAllText($layoutPath)
  $ly = $ly.Replace("آیه به آیه تا آسمان", "نورا | سوپراپلیکیشن فرهنگی و مذهبی پایگاه بسیج حسن‌آباد خالصه")
  [System.IO.File]::WriteAllText($layoutPath, $ly, $utf8NoBom)
}

$manifestJsonPath = "$PWD\public\manifest.json"
if (Test-Path $manifestJsonPath) {
  $mj = [System.IO.File]::ReadAllText($manifestJsonPath)
  $mj = $mj.Replace("آیه به آیه تا آسمان", "نورا")
  [System.IO.File]::WriteAllText($manifestJsonPath, $mj, $utf8NoBom)
}

$manifestTsPath = "$PWD\app\manifest.ts"
if (Test-Path $manifestTsPath) {
  $mt = [System.IO.File]::ReadAllText($manifestTsPath)
  $mt = $mt.Replace("آیه به آیه تا آسمان", "نورا")
  [System.IO.File]::WriteAllText($manifestTsPath, $mt, $utf8NoBom)
}

# 4. اصلاح صفحه ختم (/khatm) برای دریافت خودکار آیه جدید هنگام ورود
$khatmPath = "$PWD\app\khatm\page.tsx"
if (Test-Path $khatmPath) {
  $kh = [System.IO.File]::ReadAllText($khatmPath)
  $oldBlock = @'
        if (pastVerses.length > 0) {
          setVerseHistory(pastVerses);
          setCurrentIndex(pastVerses.length - 1);
          setLoadingVerse(false);
        } else {
          setLoadingVerse(false);
          void getNextVerse();
        }
'@
  $newBlock = @'
        if (pastVerses.length > 0) {
          setVerseHistory(pastVerses);
          setCurrentIndex(pastVerses.length - 1);
        }
        setLoadingVerse(false);
        void getNextVerse();
'@
  $kh = $kh.Replace($oldBlock, $newBlock)
  [System.IO.File]::WriteAllText($khatmPath, $kh, $utf8NoBom)
}

Write-Host "✅ App renamed to Noora, Khatm title kept as Ayah be Ayah ta Aseman, and new verse loads automatically!" -ForegroundColor Green