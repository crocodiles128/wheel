# Sorteio Omterra — instalação e guia de uso

Este guia explica como instalar e operar a versão atual do sorteio Omterra. O sistema sorteia os números de **001 a 850**, sem repetir números já sorteados, e mostra a abertura em caixas CS numa janela de telão separada. Não há inscrição de participantes, banco de dados ou roleta circular.

## 1. O que é necessário

- Um computador Windows com o **XAMPP** instalado.
- Um navegador atualizado, como Google Chrome ou Microsoft Edge.
- Para usar um telão: televisão ou projetor conectado ao computador.
- A pasta `data` precisa permitir que o Apache grave em `data\raffle-state.json`.

O XAMPP fornece o servidor Apache e o PHP usados pelo sorteio. **Não é necessário iniciar o MySQL, instalar Node.js, Composer ou outras dependências.**

## 2. Instalar no XAMPP

1. Copie os arquivos do projeto para:

   ```text
   C:\xampp\htdocs\wheel
   ```

   A estrutura do projeto deve ser mantida, principalmente a pasta `data` e o arquivo `data\raffle-state.json`.

2. Abra o **XAMPP Control Panel**.
3. Na linha **Apache**, clique em **Start** e confirme que o serviço iniciou.
4. Abra o Chrome ou o Edge e acesse:

   ```text
   http://localhost/wheel/
   ```

   Se instalou o projeto numa pasta com outro nome, substitua `wheel` pelo nome dessa pasta.

5. Confirme que a página carregou a quantidade de números disponíveis e que o painel não mostra erro de conexão.

> **Importante:** abra o endereço pelo servidor (`http://localhost/...`). Não abra `index.html` diretamente pelo Explorador de Arquivos (`file:///...`) nem use a pré-visualização estática do VS Code. Esses modos não executam a API PHP, que é responsável pelo sorteio e pela gravação do histórico.

### Permissão para salvar os sorteios

O arquivo `data\raffle-state.json` guarda os números disponíveis e o histórico. O Apache precisa ter permissão de gravação nessa pasta e arquivo. Na instalação padrão do XAMPP isso costuma funcionar sem configuração adicional.

Se o painel apresentar erro ao sortear ou resetar, verifique se:

- `C:\xampp\htdocs\wheel\data\raffle-state.json` existe;
- o arquivo não está marcado como somente leitura;
- a conta que executa o Apache pode modificar o arquivo e a pasta `data`.

Não apague nem substitua esse arquivo durante um sorteio em andamento.

## 3. Preparar o telão no Windows

1. Conecte a televisão ou o projetor ao computador e selecione nele a entrada correta, como HDMI.
2. No teclado, pressione **Windows + P**.
3. No menu de projeção, selecione **Estender**. Esse modo cria uma área de trabalho adicional para o telão; **Duplicar** mostra a mesma imagem nas duas telas e não é o modo recomendado para este fluxo.
4. Se necessário, abra **Configurações > Sistema > Tela**. Clique em **Identificar** para descobrir qual monitor é o telão e arraste os retângulos dos monitores para representar a posição física deles. Clique em **Aplicar**.
5. Volte à página do painel em `http://localhost/wheel/` e clique em **Abrir telão CS**. Se o navegador perguntar, permita pop-ups para o site.
6. A janela separada **Omterra | Telão CS** abrirá. Se estiver no monitor errado:
   - use **Alt + Tab** para selecioná-la;
   - arraste a barra superior da janela até o telão; ou
   - com a janela selecionada, pressione **Windows + Shift + Seta para a esquerda/direita** para movê-la para o outro monitor.
7. Quando a janela estiver no telão, pressione **F11** para ocupar a tela inteira. Pressione **F11** novamente para sair desse modo.

Mova a janela **antes** de pressionar F11, pois a tela inteira pode ocultar a barra superior usada para arrastá-la.

## 4. Fazer um sorteio

1. Mantenha abertas a página do painel e a janela do telão no mesmo navegador.
2. Confirme que o painel informa que o telão está conectado. A própria janela do telão também mostra o estado da conexão.
3. Se quiser efeitos sonoros, clique em **Som desligado** no painel. O som começa desligado e pode ser ligado ou desligado a qualquer momento. Aumente também o volume do computador e confira se a aba do navegador não está silenciada.
4. Clique em **Sortear número**. O servidor seleciona um número ainda disponível, grava o resultado e envia a animação para o telão.
5. Aguarde a animação terminar antes de iniciar o próximo sorteio, para que cada revelação fique clara para quem está assistindo.

O número sorteado aparece no painel e no telão. Atualizar ou fechar a página não devolve números ao conjunto: o histórico fica salvo em `data\raffle-state.json`.

## 5. Resetar números de teste

O botão **Resetar números** serve para preparar o sistema para uma nova rodada de testes. Ao confirmar:

- todos os números de **001 a 850** voltam ao conjunto disponível;
- o histórico de números sorteados é apagado;
- o painel e o telão passam a mostrar o estado reiniciado.

Essa operação afeta **todos** os sorteios registrados, não apenas um resultado específico, e não tem botão de desfazer. Use-a somente quando tiver certeza de que o histórico pode ser apagado — de preferência antes do evento. O botão fica indisponível enquanto a animação estiver em andamento.

## 6. Arquivos usados pelo sistema

Não remova estes arquivos ou pastas se quiser manter o sorteio funcionando:

- `index.html`, `style.css` e `omterra.css` — painel de controle e identidade visual;
- `roleta-v2.js` — comportamento do painel e comunicação com o telão;
- `roleta-api.php` — leitura, sorteio, reset e gravação do estado no servidor;
- `telao-v2.html`, `telao-v2.css` e `telao-v2.js` — apresentação em janela separada;
- `data\raffle-state.json` — números disponíveis e histórico persistente;
- `data\.htaccess` — impede o acesso direto aos dados por servidores Apache.

O painel e o telão precisam ser servidos pela **mesma origem**. Use o botão **Abrir telão CS** em vez de abrir uma cópia por outro endereço. Por exemplo, não misture `http://localhost/wheel/` com `http://127.0.0.1/wheel/`: apesar de ambos apontarem para o computador local, o navegador os trata como origens diferentes.

## 7. Solução de problemas

### “Não foi possível carregar os números” ou erro da API

- Confira se o Apache está iniciado no XAMPP.
- Acesse pelo endereço `http://localhost/wheel/`, não por `file:///...` nem pela pré-visualização do VS Code.
- Confirme que `roleta-api.php` está na pasta do projeto e que `data\raffle-state.json` pode ser lido e gravado pelo Apache.

### O botão de sortear pede para abrir o telão

- Clique em **Abrir telão CS** no painel.
- Permita pop-ups para `localhost` se o navegador os bloquear.
- Aguarde a mensagem de conexão no painel e no telão.
- Mantenha as duas janelas no mesmo navegador e use o botão do painel para abrir o telão.

### A imagem não aparece na televisão ou no projetor

- Pressione **Windows + P** e selecione **Estender**.
- Confira a entrada HDMI da televisão/projetor e a disposição dos monitores em **Configurações > Sistema > Tela**.
- Selecione a janela do telão com **Alt + Tab**, mova-a para o monitor correto e pressione **F11**.

### O som não é ouvido

- Ligue o som pelo botão no painel; ele começa desligado.
- Verifique o volume do Windows, a saída de áudio selecionada e se a aba do navegador está silenciada.
- Alguns navegadores só liberam áudio depois do clique explícito no botão de som.

## 8. Hospedagem fora do XAMPP

O servidor de hospedagem precisa executar PHP e permitir que o processo do servidor grave em `data\raffle-state.json`. Em Apache, mantenha também a proteção de `data\.htaccess`; em servidores que não usam Apache, configure uma regra equivalente para bloquear o acesso web direto à pasta `data`.

O painel e o endpoint da API não têm login próprio. Em hospedagem acessível pela internet, restrinja o acesso no servidor ou na rede antes de usar: quem puder acessar a API poderá sortear ou resetar o conjunto.
