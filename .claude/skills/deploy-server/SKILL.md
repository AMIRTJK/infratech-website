---
name: deploy-server
description: Обновить сайт infratech.tj на боевом сервере (Windows Server, RDP) из локального репозитория — собрать архив, перенести через RDP, установить, проверить. Используй, когда просят "закинь на сервер", "обнови сервер", "задеплой", "выложи изменения".
---

# Деплой infratech.tj на сервер

Проверенный порядок действий (первый раз выполнен 2026-12-03). Действуй по нему сразу, ничего заново не исследуй.
Общая инструкция для людей — `docs/DEPLOY.md`; здесь только то, что нужно агенту.

## Факты о сервере (не перепроверяй без причины)

- Windows Server, **без интернета**. RDP `62.122.141.239:12213`, пользователь `administrator`. Учётные данные сохранены в mstsc — пароль **никогда** не вводишь сам, если спросит — просит пользователь.
- Всё в `C:\infratech`: `app\` (client = Next.js standalone, server = Fastify dist, node\node.exe), `config\`, `data\app.sqlite`, `certs\`, `logs\`, `services\` (WinSW), `tools\` (caddy.exe, WinSW).
- Службы: `InfratechApi` (127.0.0.1:4000), `InfratechWeb` (127.0.0.1:3000), `InfratechProxy` (Caddy, 80/443).
- `config\Caddyfile` — **HTTPS-вариант** (сертификат GlobalSign `*.infratech.tj` в `certs\`, до 2027-06-16). `config\server.env` — почта через внутренний шлюз `192.168.100.60:25` без логина. **Оба файла не трогать.** `install.ps1` их не перезаписывает (создаёт только если нет).
- Обновление = новый `app\` + `tools\`; `config`, `data`, `certs`, `logs` сохраняются.

## Шаг 0. Предпроверка (локально)

```bash
git status -sb            # должно быть чисто и up to date с origin
git log --oneline -5
npm run typecheck && npm test && npm run lint
```
Сравнить с версией на сервере (`C:\infratech\version.txt` содержит коммит) — `git diff --stat <коммит_сервера> HEAD`.
Если правки трогают `server/src/config/config.ts` — убедиться, что текущий `server.env` на сервере остаётся валидным (новые переменные должны иметь default).

## Шаг 1. Собрать архив (локально, в фоне, ~3 мин, нужен интернет)

**По умолчанию — лёгкий пакет `-AppOnly`** (~27 МБ, только код client+server, без Node.js/Caddy/WinSW):
```powershell
cd C:\Users\Acer\Desktop\KM\front\infratech-website; powershell -NoProfile -ExecutionPolicy Bypass -File deploy\build-package.ps1 -AppOnly *>&1 | Out-File -Encoding utf8 "$env:TEMP\infratech-build.log"; $z = Get-ChildItem deploy\out\*.zip | Sort-Object LastWriteTime | Select-Object -Last 1; $z.FullName; (Get-FileHash $z.FullName -Algorithm SHA256).Hash
```
Полный пакет (без `-AppOnly`, ~80 МБ) — только если менялись версия Node.js (`.nvmrc`/`NodeMajor`), Caddy или WinSW, или сайт ставится на чистый сервер.
Запускать с `run_in_background`. Результат: `deploy\out\infratech-app-ГГГГММДД-ЧЧММ.zip` (или `infratech-full-…`) и его хэш. Пока собирается — делать шаг 2.

## Работа с RDP-окном (важно — тут теряется больше всего времени)

- computer-use: `request_access` для «Подключение к удаленному рабочему столу» **с `clipboardRead` и `clipboardWrite`**.
- Найти окно сессии и вывести вперёд (open_application часто открывает новое пустое окно вместо сессии):
  ```powershell
  $p = Get-Process mstsc | ? MainWindowTitle -like '*62.122.141.239*'
  Add-Type -Name W -Namespace U -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int c); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);'
  [U.W]::ShowWindow($p.MainWindowHandle,9); [U.W]::SetForegroundWindow($p.MainWindowHandle)
  ```
  Если сессии нет — `Start-Process mstsc`, адрес уже подставлен, нажать «Подключить».
- PowerShell на сервере: в проводнике сервера в адресной строке (`ctrl+l`) набрать `powershell` + Enter — откроется **админский** PowerShell в текущей папке.
- **Перед каждым вводом кликнуть внутрь окна PowerShell сервера** и сделать zoom: фокус часто уходит в проводник сервера или в окно Claude. Текст, набранный в проводник, превращается в поиск по файлам + Enter — опасно.
- `type` с завершающим `\n` команду **не запускает** (появляется `>>`) — после `type` всегда отдельный `key Return`.
- Вывод не читать со скриншотов: заканчивать команду `| Out-String -Width 400 | Set-Clipboard; "DONE"` и затем `read_clipboard` (буфер RDP синхронизируется). Кириллица из файлов с BOM может прийти кракозябрами — смысл обычно ясен.
- Скриншоты брать с `scale 0.5–0.6`, мелкое — через `zoom`.

## Шаг 2. Бэкап на сервере

```powershell
$b="C:\infratech-backup-"+(Get-Date -Format 'yyyyMMdd-HHmm'); New-Item -ItemType Directory $b | Out-Null; Copy-Item C:\infratech\config,C:\infratech\data,C:\infratech\version.txt $b -Recurse; robocopy C:\infratech\app "$b\app" /E /NFL /NDL /NJH /NJS /NP | Out-Null; cls; gci $b | select Name
```
(`app` копируется, чтобы можно было откатиться — см. «Откат».)

## Шаг 3. Перенести архив

1. Локально: `Set-Clipboard -Path "<полный путь к zip>"`.
2. В проводнике сервера открыть `C:\` (`ctrl+l`, `C:\`, Enter), **кликнуть в пустое место** (снять выделение), `ctrl+v`. Канал медленный (~0,25 МБ/с): лёгкий пакет ~2 мин, полный ~6 мин — ждать одним `wait`, не дёргать.
3. В PowerShell сервера — распаковка **через `tar`** (секунды; `Expand-Archive` на том же архиве идёт минуты):
```powershell
cls; $n="infratech-app-ГГГГММДД-ЧЧММ"; $z="C:\$n.zip"; "HASH OK: " + ((Get-FileHash $z -Algorithm SHA256).Hash -eq '<ХЭШ>'); Unblock-File $z; New-Item -ItemType Directory "C:\$n" -Force | Out-Null; tar.exe -xf $z -C "C:\$n"; gc "C:\$n\infratech-setup\version.txt"
```
Ожидать `HASH OK: True` и в version.txt новый коммит. Имя `ИНСТРУКЦИЯ.md` внутри архива отображается кракозябрами — это нормально.

## Шаг 4. Установка (простой сайта ~1 мин)

```powershell
cls; cd C:\; powershell -NoProfile -ExecutionPolicy Bypass -File C:\infratech-app-ГГГГММДД-ЧЧММ\infratech-setup\install.ps1
```
Лёгкий пакет `install.ps1` распознаёт сам (нет `app\node\node.exe`): обновляет только `app\client` и `app\server`, Node.js и `tools\` не трогает.
Ждать ~90 с. Ожидаемый итог: `[OK] Infratech API`, `[OK] Infratech Web`, **`[ОШИБКА] Infratech Proxy (Caddy) не отвечает на http://127.0.0.1/` — это ЛОЖНАЯ тревога**: Caddyfile слушает только имя infratech.tj по HTTPS. Нажать Enter, чтобы закрыть, и проверить шагом 5.

## Шаг 5. Проверка

На сервере:
```powershell
cls; & { Get-Service Infratech* | % { $_.Name+' : '+$_.Status }; "HTTPS -> " + (curl.exe -sk -o NUL -w "%{http_code}" --resolve infratech.tj:443:127.0.0.1 https://infratech.tj/); "HTTP->HTTPS -> " + (curl.exe -s -o NUL -w "%{http_code} %{redirect_url}" -H "Host: infratech.tj" http://127.0.0.1/); "version: " + (gc C:\infratech\version.txt); gc C:\infratech\logs\InfratechApi.err.log -Tail 5 } | Out-String -Width 300 | Set-Clipboard; "DONE"
```
Норма: все три `Running`, `HTTPS -> 200`, `308 https://infratech.tj/`, новый коммит. (`/api/health` через прокси даёт 404 — health живёт на `/health` самого API, это нормально.)
Локально: `curl -s -o /dev/null -w "%{http_code}\n" https://infratech.tj/` → `200`.

## Шаг 6. Уборка

Пользователь хочет, чтобы после **успешной** проверки (шаг 5) на сервере в `C:\` оставался только `infratech` (решение от 2026-12-04). Если в запросе не сказано иное — удалить архив, распакованную папку и все бэкапы:
```powershell
cls; Remove-Item C:\infratech-*.zip -Force; gci C:\ -Directory | ? { $_.Name -like 'infratech-*' } | % { cmd /c rd /s /q $_.FullName }; Clear-RecycleBin -Force -EA 0; gci C:\ | select Name | Out-String | Set-Clipboard; "DONE"
```
Шаблон `infratech-*` не задевает саму папку `C:\infratech` (в имени нет дефиса). Если проверка не прошла — ничего не удалять, сначала откат.

## Откат

Остановить службы (`Stop-Service InfratechProxy,InfratechWeb,InfratechApi`), `robocopy <бэкап>\app C:\infratech\app /MIR`, при необходимости вернуть `config`/`data` из бэкапа, запустить службы (`Start-Service InfratechApi,InfratechWeb,InfratechProxy`), проверить шагом 5.

## Правила

- Ничего не коммитить/пушить без просьбы пользователя.
- Не выводить в буфер/чат значения из `server.env` (там могут быть пароли) — только имена ключей.
- Не менять `config\Caddyfile`, `config\server.env`, `certs\` в рамках деплоя.
- В конце коротко отчитаться: версия/коммит, статус служб, код ответа сайта, что осталось на сервере.
