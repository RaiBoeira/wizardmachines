# wizardmachines

Aplicativo de Wizards on Death Machines, com catálogo oficial do Notion e fichas de partida no navegador.

## Usar

As abas são Meu Personagem, Personagens, Cartas e habilidades, Inimigos, Inimigo do Jogo e Baralho de dados. Escolher um personagem cria uma cópia independente. Atributos, recursos, cartas e ilustração são salvos automaticamente neste navegador. Substituir uma seleção pede confirmação. Atualizações do catálogo não alteram a partida. Os valores do inimigo não sincronizam entre jogadores.

Limpar os dados do site apaga a partida e o acesso lembrado. O armazenamento é específico do navegador e do endereço: dados da versão local não migram automaticamente para o GitHub Pages. O catálogo fica em cache; não há instalação offline completa nem backup remoto das fichas.

## Administrador

Ative Modo administrador e informe uma chave da integração do Notion com acesso às três bases do jogo. Lembrar acesso neste navegador guarda a credencial cifrada em IndexedDB, usando uma chave Web Crypto não exportável. Esquecer acesso remove a credencial. Código executado na mesma origem ainda consegue usar o acesso: a criptografia local não protege contra scripts maliciosos. Não use essa opção em computadores compartilhados.

A autorização é validada pelo Notion. O checkbox não concede permissões. Modelos no catálogo podem ser editados com acesso conectado; fichas pessoais continuam sendo locais. A API verifica versão e base de origem antes das gravações. Gravações de múltiplas linhas não são transacionais. Criações com resultado incerto não são repetidas automaticamente.

## Publicar no GitHub Pages

O workflow `.github/workflows/pages.yml` publica `dist/` a partir de `main`. Configure Pages para usar GitHub Actions. O secret de Actions `NOTION_TOKEN` permite atualizar o catálogo a cada 10 minutos (sujeito aos atrasos do GitHub) e antes de publicar. Use preferencialmente uma integração de somente leitura nesse secret. A integração do navegador pode ter leitura, atualização e inserção. Nenhuma chave é incluída no pacote público.

As atualizações dos administradores vão diretamente ao Notion; visitantes recebem a próxima cópia publicada do catálogo. O navegador consulta essa cópia a cada 30 segundos. Os agendamentos do GitHub podem atrasar ou ser desativados após 60 dias sem atividade no repositório público. O workflow também pode ser acionado manualmente.

```
node scripts/export-catalog.mjs --local
node scripts/build.mjs
node --test
```

A exportação local consulta o servidor abaixo. No workflow, a exportação usa NOTION_TOKEN do ambiente. O build copia somente arquivos públicos selecionados e aplica uma política de conteúdo que não carrega scripts externos.

## Rodar localmente

Requer Node.js 22 ou superior. Execute `node server.mjs` ou `Iniciar.ps1`, e acesse http://127.0.0.1:4317. A chave local é protegida pelo Windows DPAPI e fica fora do repositório, em `%LOCALAPPDATA%\WizardsOnDeathMachines\notion-token.dpapi`. O servidor só escuta em loopback e valida origem e campos de escrita. A versão estática não depende desse servidor.

A API do Notion está fixada em 2025-09-03. O baralho de dados está incluído em `public/deck.html`, com rolagens independentes de 1 a 8 dados.

Personagens jogadores têm dois slots numerados de equipamento, além do consumível. Fichas locais antigas migram automaticamente: Slot 3 sai da ficha ativa e sua linha fica preservada em retiredEquipment no armazenamento local. Recursos e demais valores da partida são mantidos.
