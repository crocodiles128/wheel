# Como gerar o instalador .exe (com ícone personalizado)

Este arquivo explica como transformar o script `INSTALAR_GITHUB.ps1` em um único arquivo `.exe` que você pode enviar para pessoas leigas. Elas só precisam dar duplo clique e o programa faz tudo sozinho.

---

## O que você vai precisar

- Um computador com **Windows**
- **PowerShell** (já vem instalado no Windows)
- Conexão com a **internet**
- Um arquivo de ícone `.ico` (opcional, para personalizar o ícone do .exe)

---

## Passo a passo

### 1. Abra o PowerShell como Administrador

1. Clique no botão **Iniciar** do Windows.
2. Digite `PowerShell`.
3. Clique com o **botão direito** sobre o PowerShell.
4. Escolha **Executar como Administrador**.
5. Se aparecer uma janela pedindo permissão, clique em **Sim**.

### 2. Instale o módulo ps2exe

Cole o comando abaixo no PowerShell e tecle **Enter**:

```powershell
Install-Module ps2exe -Scope CurrentUser -Force
```

Se aparecer uma pergunta perguntando se você confia no repositório, digite **S** e tecle **Enter**.

### 3. Converta o script em .exe

Vá até a pasta do projeto e rode o comando de conversão.

**Se você tem um ícone (.ico):**

```powershell
cd C:\xampp\htdocs\wheel
ps2exe -InputFile INSTALAR_GITHUB.ps1 -OutputFile InstaladorSorteio.exe -IconFile "caminho\para\seu\icone.ico"
```

**Se você NÃO tem um ícone (vai usar o padrão):**

```powershell
cd C:\xampp\htdocs\wheel
ps2exe -InputFile INSTALAR_GITHUB.ps1 -OutputFile InstaladorSorteio.exe
```

O programa vai gerar o arquivo `InstaladorSorteio.exe` na mesma pasta.

### 4. Envie apenas o .exe

Após a conversão, você terá um único arquivo:

```
InstaladorSorteio.exe
```

Esse é o único arquivo que você precisa enviar para as pessoas leigas (por WhatsApp, e-mail, pendrive, etc.).

---

## Como a pessoa leiga usa o .exe

1. Ela recebe o `InstaladorSorteio.exe`.
2. Clica com o **botão direito** no arquivo.
3. Escolhe **Executar como Administrador**.
4. O programa faz todo o resto:
   - Verifica se o XAMPP está instalado (se não, baixa e inicia a instalação).
   - Baixa os arquivos do sorteio diretamente do GitHub.
   - Ajusta as permissões da pasta `data/`.
   - Inicia o Apache (servidor do XAMPP).
   - Abre o navegador em `http://localhost/wheel/`.

> **Atenção:** durante a instalação do XAMPP, uma janela do instalador vai abrir. A pessoa precisa clicar nas telas normalmente (Next > Next > Finish). Depois de terminar, ela volta no programa e aperta qualquer tecla para continuar.

---

## Arquivos na pasta do projeto

| Arquivo | Para que serve |
|---------|----------------|
| `INSTALAR_GITHUB.ps1` | Script principal que o .exe vai executar |
| `INSTALAR.ps1` | Script alternativo (copia arquivos da pasta local, não do GitHub) |
| `INSTALAR.bat` | Atalho simples para rodar o `INSTALAR.ps1` |
| `README.md` | Manual de uso do sorteio (para o dia do evento) |

---

## Dicas

- Mantenha o `INSTALAR_GITHUB.ps1` na mesma pasta onde você gera o .exe, pois o `ps2exe` precisa dele como entrada.
- Se quiser mudar o ícone depois, basta gerar um novo .exe com o parâmetro `-IconFile`.
- Teste o .exe em um computador limpo antes de enviar para várias pessoas, para garantir que tudo funciona.

--- 

Boa sorte com o sorteio! 🎰