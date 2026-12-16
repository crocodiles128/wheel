# ==============================================================================
# INSTALAR_GITHUB.ps1 - Instalador automático do Sorteio Omterra (baixando do GitHub)
# ==============================================================================
# Este script:
# 1. Verifica/instala o XAMPP (Apache + PHP)
# 2. Baixa os arquivos do sorteio diretamente do GitHub
# 3. Ajusta permissões da pasta data/ para o Apache gravar os sorteios
# 4. Inicia o Apache
# 5. Abre o navegador no endereço correto
#
# COMO CONVERTER PARA .EXE (com ícone customizado):
#   1. No PowerShell (como Administrador):
#      Install-Module ps2exe -Scope CurrentUser -Force
#   2. Rode:
#      ps2exe -InputFile INSTALAR_GITHUB.ps1 -OutputFile InstaladorSorteio.exe -IconFile "seu_icone.ico"
#
# COMO USAR O .EXE:
#   - Clique com o botão direito no .exe e escolha "Executar como Administrador"
#   - É necessário internet para baixar o XAMPP e os arquivos do GitHub
# ==============================================================================

# Força execução como Administrador
if (!([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "========================================================" -ForegroundColor Yellow
    Write-Host "  Este script precisa ser executado como Administrador." -ForegroundColor Yellow
    Write-Host "  Clique com o botão direito no arquivo e escolha:" -ForegroundColor Yellow
    Write-Host "  'Executar como Administrador'" -ForegroundColor Yellow
    Write-Host "========================================================" -ForegroundColor Yellow
    Pausar
    exit
}

# --- Configurações ---
$projetoNome      = "wheel"
$caminhoHtdocs    = "C:\xampp\htdocs"
$caminhoProjeto   = Join-Path $caminhoHtdocs $projetoNome
$caminhoXampp     = "C:\xampp"
$urlXamppInstaller = "https://www.apachefriends.org/xampp-files/8.2.12/xampp-windows-x64-8.2.12-Installer.exe"
$nomeInstaladorXampp = "$env:TEMP\xampp-installer.exe"
$urlGitHubZip     = "https://github.com/crocodiles128/wheel/archive/refs/heads/main.zip"
$caminhoZip       = "$env:TEMP\wheel-github.zip"
$pastaExtraida    = "$env:TEMP\wheel-main"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  INSTALADOR AUTOMÁTICO - SORTEIO OMTERRA (WHEEL)" -ForegroundColor Cyan
Write-Host "  (baixando arquivos do GitHub)" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# --- Função: esperar o usuário pressionar uma tecla ---
function Pausar([string]$mensagem = "Pressione qualquer tecla para continuar...") {
    Write-Host ""
    Write-Host $mensagem -ForegroundColor Gray
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
}

# --- Função: verificar se o XAMPP já está instalado ---
function Testar-XamppInstalado {
    if (Test-Path "$caminhoXampp\xampp-control.exe") { return $true }
    if (Test-Path "$caminhoXampp\apache\httpd.exe") { return $true }
    return $false
}

# --- Função: baixar arquivo com barra de progresso ---
function Baixar-Arquivo([string]$url, [string]$destino) {
    Write-Host "Baixando: $url" -ForegroundColor Cyan
    Write-Host "Salvando em: $destino" -ForegroundColor Gray
    $webClient = New-Object System.Net.WebClient
    $event = New-Object System.EventHandler<System.Net.DownloadProgressChangedEventArgs>({
        param($sender, $e)
        $percent = $e.ProgressPercentage
        Write-Progress -Atividade "Baixando..." -Status ("{0}% concluído" -f $percent) -PercentComplete $percent
    })
    $webClient.add_DownloadProgressChanged($event)
    try {
        $webClient.DownloadFile($url, $destino)
        Write-Progress -Atividade "Baixando..." -Completed
        Write-Host "Download concluído com sucesso!" -ForegroundColor Green
        return $true
    }
    catch {
        Write-Progress -Atividade "Baixando..." -Completed
        Write-Error "Falha ao baixar o arquivo. Verifique sua conexão com a internet."
        return $false
    }
    finally {
        $webClient.Dispose()
    }
}
# ==============================================================================
# PASSO 1 - Verificar/instalar o XAMPP
# ==============================================================================
Write-Host "[1/5] Verificando se o XAMPP está instalado..." -ForegroundColor Cyan

if (Testar-XamppInstalado) {
    Write-Host "XAMPP já está instalado em C:\xampp" -ForegroundColor Green
}
else {
    Write-Host "XAMPP não encontrado. Será necessário baixar e instalar." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "O instalador do XAMPP tem cerca de 150 MB." -ForegroundColor Gray
    Write-Host "Após baixar, siga as telas do instalador (Next > Next > Finish)." -ForegroundColor Yellow
    Write-Host "Mantenha as opções padrão. Apache e PHP são suficientes (MySQL não é necessário)." -ForegroundColor Yellow
    Write-Host ""

    Pausar -mensagem "Pressione qualquer tecla para começar o download do XAMPP..."

    $sucessoDownload = Baixar-Arquivo -url $urlXamppInstaller -destino $nomeInstaladorXampp
    if (-not $sucessoDownload) {
        Write-Host ""
        Write-Host "Não foi possível baixar o XAMPP automaticamente." -ForegroundColor Red
        Write-Host "Por favor, baixe manualmente em: https://www.apachefriends.org" -ForegroundColor Red
        Write-Host "Depois rode este script (ou o .exe) novamente." -ForegroundColor Red
        Pausar
        exit
    }

    Write-Host ""
    Write-Host "Iniciando o instalador do XAMPP..." -ForegroundColor Cyan
    Write-Host "Siga as telas do instalador. Ao terminar, volte aqui e pressione qualquer tecla." -ForegroundColor Yellow
    Write-Host ""

    Start-Process -FilePath $nomeInstaladorXampp -ArgumentList '/SILENT' -Wait -Passthrough | Out-Null

    Pausar -mensagem "Após finalizar a instalação do XAMPP, pressione qualquer tecla aqui para continuar..."

    if (-not (Testar-XamppInstalado)) {
        Write-Host "Ainda não detectamos o XAMPP em C:\xampp." -ForegroundColor Red
        Write-Host "Verifique se a instalação foi concluída e rode este script novamente." -ForegroundColor Red
        Pausar
        exit
    }

    Write-Host "XAMPP instalado com sucesso!" -ForegroundColor Green
}
# ==============================================================================
# PASSO 2 - Baixar os arquivos do GitHub
# ==============================================================================
Write-Host ""
Write-Host "[2/5] Baixando os arquivos do sorteio do GitHub..." -ForegroundColor Cyan

if (Test-Path $caminhoZip) { Remove-Item -Force -Path $caminhoZip -ErrorAction SilentlyContinue }
if (Test-Path $pastaExtraida) { Remove-Item -Recurse -Force -Path $pastaExtraida -ErrorAction SilentlyContinue }

$sucessoGit = Baixar-Arquivo -url $urlGitHubZip -destino $caminhoZip
if (-not $sucessoGit) {
    Write-Host ""
    Write-Host "Falha ao baixar os arquivos do GitHub." -ForegroundColor Red
    Write-Host "Verifique sua conexão com a internet e tente novamente." -ForegroundColor Red
    Pausar
    exit
}

Write-Host ""
Write-Host "Extraindo arquivos..." -ForegroundColor Cyan

Expand-Archive -Path $caminhoZip -DestinationPath $env:TEMP -Force

if (-not (Test-Path $pastaExtraida)) {
    Write-Host "Falha ao extrair os arquivos do GitHub." -ForegroundColor Red
    Pausar
    exit
}

Write-Host "Arquivos extraídos com sucesso." -ForegroundColor Green
# ==============================================================================
# PASSO 3 - Copiar arquivos para C:\xampp\htdocs\wheel
# ==============================================================================
Write-Host ""
Write-Host "[3/5] Copiando arquivos para C:\xampp\htdocs\wheel..." -ForegroundColor Cyan

if (-not (Test-Path $caminhoHtdocs)) {
    New-Item -ItemType Directory -Path $caminhoHtdocs -Force | Out-Null
}

if (Test-Path $caminhoProjeto) {
    Remove-Item -Recurse -Force -Path $caminhoProjeto -ErrorAction SilentlyContinue
}
New-Item -ItemType Directory -Path $caminhoProjeto -Force | Out-Null

Get-ChildItem -Path $pastaExtraida -Exclude .git | ForEach-Object {
    $destinoItem = Join-Path $caminhoProjeto $_.Name
    if ($_.PSIsContainer) {
        Copy-Item -Recurse -Force -Path $_.FullName -Destination $destinoItem
    }
    else {
        Copy-Item -Force -Path $_.FullName -Destination $destinoItem
    }
}

Write-Host "Arquivos copiados para: $caminhoProjeto" -ForegroundColor Green
# ==============================================================================
# PASSO 4 - Ajustar permissões da pasta data/
# ==============================================================================
Write-Host ""
Write-Host "[4/5] Ajustando permissões da pasta data/..." -ForegroundColor Cyan

$pastaData = Join-Path $caminhoProjeto "data"

if (Test-Path $pastaData) {
    Get-ChildItem -Path $pastaData -Recurse -Force | Set-ItemProperty -Name IsReadOnly -Value $false -ErrorAction SilentlyContinue

    $permissaoOK = $false
    foreach ($grupo in @("Usuários", "Users")) {
        $cmd = "icacls `"$pastaData`" /grant `"$grupo`":(OI)(CI)F /T"
        Write-Host "Tentando permissão para grupo '$grupo'..." -ForegroundColor Gray
        $resultado = cmd /c $cmd 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "Permissões ajustadas com sucesso para '$grupo'." -ForegroundColor Green
            $permissaoOK = $true
            break
        }
    }

    if (-not $permissaoOK) {
        Write-Host "Aviso: não foi possível ajustar permissões automaticamente." -ForegroundColor Yellow
        Write-Host "Se o sorteio der erro de gravação, faça manualmente:" -ForegroundColor Yellow
        Write-Host "  1. Clique com o botão direito na pasta C:\xampp\htdocs\wheel\data"
        Write-Host "  2. Propriedades > Segurança > Edicionar > Adicionar 'Usuários' (ou 'Users') > Controle total"
    }
}
else {
    Write-Host "Aviso: pasta data/ não encontrada após a cópia." -ForegroundColor Red
}
# ==============================================================================
# PASSO 5 - Iniciar o Apache e abrir o navegador
# ==============================================================================
Write-Host ""
Write-Host "[5/5] Iniciando o Apache e abrindo o navegador..." -ForegroundColor Cyan

$servicoApache = Get-Service -Name "apache" -ErrorAction SilentlyContinue
if ($servicoApache) {
    if ($servicoApache.Status -ne 'Running') {
        Start-Service -Name "apache"
        Write-Host "Serviço Apache iniciado." -ForegroundColor Green
    }
    else {
        Write-Host "Apache já está em execução." -ForegroundColor Green
    }
}
else {
    $servicoApache2 = Get-Service -Name "Apache2.4" -ErrorAction SilentlyContinue
    if ($servicoApache2) {
        if ($servicoApache2.Status -ne 'Running') {
            Start-Service -Name "Apache2.4"
            Write-Host "Serviço Apache2.4 iniciado." -ForegroundColor Green
        }
        else {
            Write-Host "Apache2.4 já está em execução." -ForegroundColor Green
        }
    }
    else {
        Write-Host "Não foi possível iniciar o Apache como serviço." -ForegroundColor Yellow
        Write-Host "Abra o XAMPP Control Panel e clique em Start no Apache manualmente." -ForegroundColor Yellow
    }
}

Start-Sleep -Seconds 3

$endereco = "http://localhost/$projetoNome/"
$navegadorAberto = $false

$caminhosChrome = @(
    "C:\Program Files\Google\Chrome\Application\chrome.exe",
    "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
)
foreach ($c in $caminhosChrome) {
    if (Test-Path $c) {
        Start-Process -FilePath $c -ArgumentList $endereco
        Write-Host "Google Chrome aberto em: $endereco" -ForegroundColor Green
        $navegadorAberto = $true
        break
    }
}

if (-not $navegadorAberto) {
    $caminhosEdge = @(
        "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
    )
    foreach ($c in $caminhosEdge) {
        if (Test-Path $c) {
            Start-Process -FilePath $c -ArgumentList $endereco
            Write-Host "Microsoft Edge aberto em: $endereco" -ForegroundColor Green
            $navegadorAberto = $true
            break
        }
    }
}

if (-not $navegadorAberto) {
    Start-Process $endereco
    Write-Host "Navegador padrão aberto em: $endereco" -ForegroundColor Green
}

# ==============================================================================
# Final
# ==============================================================================
Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  INSTALAÇÃO CONCLUÍDA!" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "O sorteio está disponível em:  $endereco" -ForegroundColor Yellow
Write-Host ""
Write-Host "COMO USAR NO DIA DO EVENTO:" -ForegroundColor Cyan
Write-Host "  1. Deixe o XAMPP Control Panel aberto com o Apache iniciado."
Write-Host "  2. Acesse http://localhost/wheel/ no navegador."
Write-Host "  3. Conecte a TV/projetor, pressione Windows + P e escolha Estender."
Write-Host "  4. Clique em 'Abrir telão CS' e mova a janela para a TV (F11 para tela cheia)."
Write-Host ""
Write-Host "Se algo der errado, leia o arquivo README.md na pasta do projeto."
Write-Host ""
Pausar -mensagem "Pressione qualquer tecla para fechar esta janela..."