# Rollout

CRUD de serviços feito com **React + TypeScript + Vite**, publicado como **web app do Google Apps Script** e persistido em **Google Sheets**. A interface segue o **IBM Carbon Design System** (`@carbon/react`) com tipografia **IBM Plex Sans** embarcada no bundle. O frontend é organizado em **Atomic Design** (átomos, moléculas, organismos, templates e páginas).

## Recursos

- Listagem com ordenação por coluna, busca, filtro por status, paginação, **progresso do checklist** na tabela e visualizações em **tabela**, **cartões** ou **Kanban**.
- **Kanban por etapa do checklist**: cada coluna é uma tarefa do checklist e o serviço aparece na coluna da primeira tarefa pendente; quem concluiu tudo vai para a coluna **Concluído**. Cada coluna tem um menu ⋮ com **Exportar coluna (Excel)**, que baixa apenas os serviços daquela coluna, com checklist e anexos.
- **Importação em massa por planilha** (Excel/CSV): cria serviços novos e **atualiza pelo OC** quando ele já existe.
- **Exportação em Excel**: baixa todos os serviços no mesmo formato do modelo de importação, com as colunas do checklist, permitindo reimportar o arquivo.
- Página de **Sites e OS** com uma tabela que mostra, por serviço, o Site Id e as OS FAM (Entrega, Instalação e Panorâmica), indicando **Com OS** ou **Sem OS**, com busca, filtro, ordenação, paginação e **exportação em Excel** com cabeçalho formatado.
- Página de **Aceitação** com os serviços que têm **todas as tarefas do checklist concluídas** (Concluída) e os pendentes. A tabela é enxuta (AFL Code, Serviço, Site Id, tarefas concluídas/total e Aceitação), com busca, filtro, ordenação e paginação; a **exportação em Excel** traz todos os dados (Site Id, End Id, Projeto, ROM e uma coluna por tarefa do checklist).
- Cabeçalho com o **avatar e o e-mail** do usuário logado (`Session.getActiveUser`).
- Página de **Atividades** com as movimentações de todos os serviços: conclusões do checklist e **anexos adicionados** (com link para o arquivo). Mostra classificação (categoria/projeto), situação (concluída, pendente, atrasada ou anexo), data e datas planejadas (baseline), com busca, **filtro múltiplo por etapa**, **filtro por período/data** (hoje, 7/30 dias, mês ou intervalo personalizado), ordenação por coluna, paginação e **exportação em Excel**.
- Criação e edição em modal com três etapas: **Informações gerais**, **Responsáveis e site** e **Identificadores**.
- Página de **Configurações** para gerenciar categorias, status, criticidades, projetos, responsáveis, responsáveis técnicos, responsáveis analistas e as tarefas do checklist, com arrastar e soltar, edição inline e SLA por tarefa.
- Página de **detalhes do serviço** com todas as informações, responsáveis, site, identificadores, datas e ações de editar/excluir.
- **Edição por seção** na página de detalhes: descrição, identificadores, site e detentora, localização e responsáveis abrem um **modal com apenas os campos da seção**, sem usar o formulário completo.
- Seção de **anexos** no detalhe do serviço com upload para o Google Drive por seleção ou **arrastar e soltar** (drag and drop), organizada por tipo: **TSSR**, **DOC-D**, **DWG**, **Nota Fiscal**, **FAM Entrega**, **FAM Instalação** e **FAM Panorâmica**.
- Campos de **latitude** e **longitude** no cadastro, aceitando decimal ou graus, e seção de **mapa** na página de detalhes com link para abrir no Google Maps.
- A página de detalhes mostra as coordenadas em **decimal e em graus, minutos e segundos**.
- **Checklist** por serviço em formato de **timeline**, com as tarefas **MOS**, **Instalação** e **RFA**, incluindo SLA, progresso e data de conclusão.
- Seção de **rejeições** por serviço, com várias ocorrências, motivo, prazo de resolução, status pendente/resolvida e indicação de retorno a campo.
- Seção de **comentários** por serviço, com identificação do e-mail do autor, registro cronológico e remoção.
- Exclusão com confirmação em modal de perigo.
- Estados de carregamento, catálogo vazio, busca sem resultados e erro com ação de nova tentativa.
- Notificações de sucesso e de erro.
- Layout responsivo com Carbon Grid, DataTable, PageHeader, Modal, Tag, Select, TextInput, TextArea e InlineNotification.
- Persistência automática no Google Sheets, com criação da planilha e da aba na primeira execução.
- Bloqueio de escrita (`LockService`) para evitar condições de corrida em gravações simultâneas.

## Estrutura

```text
.
├─ src/
│  ├─ components/
│  │  ├─ atoms/               # componentes indivisíveis (tags, itens de detalhe, avisos)
│  │  ├─ molecules/           # composições pequenas (filtros, linhas de config, itens de lista)
│  │  ├─ organisms/           # seções e blocos funcionais (tabela, modais, editor)
│  │  └─ templates/           # estrutura de layout (AppShell)
│  ├─ pages/                  # telas por rota (serviços, detalhes, configurações)
│  ├─ domain/                 # regras de negócio (checklist, catálogo, config)
│  ├─ utils/                  # funções puras (datas, coordenadas, arquivos, busca, formatação)
│  ├─ types/                  # tipos compartilhados e tipagem de google.script.run
│  ├─ styles/index.scss       # Carbon + fontes IBM Plex locais
│  ├─ api.ts                  # google.script.run ou mock local
│  ├─ mockApi.ts              # modo desenvolvimento (localStorage)
│  ├─ constants.ts
│  ├─ App.tsx
│  └─ main.tsx
├─ server/
│  ├─ Code.js                 # backend Apps Script + Google Sheets
│  ├─ Tests.js                # ambiente de teste + suíte de integração
│  ├─ TestEnvironment.js      # ID da planilha de teste (gerado, ignorado)
│  ├─ appsscript.json
│  └─ Index.html              # gerado pelo build (não versionado)
├─ tests/
│  ├─ backend.test.js         # testes locais com mock do Apps Script
│  └─ helpers/gasMock.js
├─ scripts/copy-to-gas.mjs
├─ index.html
├─ tsconfig.json
├─ vite.config.ts
└─ .clasp.json
```

## Como rodar

```bash
npm install
npm run dev
```

Em desenvolvimento, `google.script.run` não existe. O app detecta isso e passa a usar um mock com `localStorage`, incluindo cinco serviços de exemplo. Para resetar os dados locais:

```js
localStorage.removeItem('gestao-servicos:mock:v1');
```

## Build para o Google Apps Script

```bash
npm run build
```

O build gera um único `dist/index.html` (JS, CSS e fontes embutidos) e copia o resultado para `server/Index.html`, que é o arquivo servido pelo `HtmlService`.

O `vite-plugin-singlefile` mantém tudo em um arquivo; as fontes IBM Plex são incorporadas como data URIs com aspas para compatibilidade com o sandbox do Apps Script.

## Publicar

O projeto já está configurado com um `scriptId` em `.clasp.json` e o `rootDir` apontando para `server/`.

```bash
# se ainda não estiver autenticado
npx clasp login

# envia Code.js, appsscript.json e Index.html
npm run gas:push
```

Depois, no editor do Apps Script:

1. **Implantar → Nova implantação**.
2. Tipo: **App da Web**.
3. **Executar como**: `Eu` (assim os visitantes usam a planilha sem precisar de acesso direto).
4. **Quem tem acesso**: conforme a necessidade da organização.
5. Autorize os escopos e abra a URL gerada.

### Primeiro acesso e planilha

Na primeira chamada ao backend, o script:

1. Cria a planilha **Rollout** (se o script estiver vinculado a uma planilha, usa a planilha ativa).
2. Cria/formatar a aba `Servicos`.
3. Guarda o ID da planilha em `PropertiesService` (`GESTAO_SERVICOS_SPREADSHEET_ID`).

Se a planilha for apagada ou o ID ficar inacessível, uma nova planilha é criada no próximo acesso.

### Escopos

O `appsscript.json` declara os escopos:

```json
"https://www.googleapis.com/auth/spreadsheets",
"https://www.googleapis.com/auth/drive"
```

O escopo `drive` (e não `drive.file`) é necessário porque `DriveApp.getFoldersByName` procura a pasta de anexos em todo o Drive. O escopo `drive.file` só dá acesso aos arquivos criados pelo próprio script, o que faz a busca por nome falhar com *"As permissões especificadas não são suficientes para chamar DriveApp.getFoldersByName"*.

## API do backend

| Função | Descrição |
| --- | --- |
| `listarServicos()` | Retorna todos os serviços ordenados por nome, apenas com o **resumo** e o checklist (progresso). Anexos, rejeições e comentários não são lidos. |
| `obterServico(id)` | Retorna um serviço completo, com anexos, checklist, rejeições e comentários. |
| `obterUsuarioAtual()` | Retorna o e-mail do usuário logado. |
| `obterConfiguracoes()` | Retorna as categorias, status e criticidades configurados. |
| `salvarConfiguracoes(config)` | Valida e persiste as opções, bloqueando a remoção de valores em uso. |
| `criarServico(payload)` | Valida, cria o registro e retorna o serviço com `id` e datas. |
| `atualizarServico(id, payload)` | Valida e atualiza o registro, preservando `criadoEm`. |
| `excluirServico(id)` | Remove o registro. |
| `importarServicos(linhas)` | Importa em massa: cria serviços novos e atualiza os que têm a mesma **OC**. Retorna criados, atualizados e erros por linha. |
| `doGet()` | Serve `server/Index.html` como web app. |

### Modelo de dados

| Coluna | Conteúdo |
| --- | --- |
| `id` | UUID gerado no servidor |
| `nome` | Nome do serviço |
| `descricao` | Descrição livre (até 500 caracteres) |
| `categoria` | Aplicação, Infraestrutura, Dados, Integração, Segurança ou Outro |
| `responsavel` | Time ou pessoa responsável |
| `responsavelTecnico` | Responsável técnico (opcional) |
| `responsavelAnalista` | Responsável analista (opcional) |
| `status` | Ativo, Em manutenção, Em desenvolvimento ou Inativo |
| `criticidade` | Alta, Média ou Baixa |
| `aflCode` | AFL Code (opcional) |
| `oc` | OC — Ordem Complexa (opcional, **única** entre os serviços) |
| `rom` | ROM (opcional) |
| `osFamEntrega` | OS FAM Entrega (opcional) |
| `osFamInstalacao` | OS FAM Instalação (opcional) |
| `osFamPanoramica` | OS FAM Panorâmica (opcional) |
| `siteId` | Site Id (opcional) |
| `endId` | End Id (opcional) |
| `idDetentora` | ID Detentora (opcional) |
| `detentora` | Detentora (opcional) |
| `projeto` | Projeto associado (opcional) |
| `timeAvaliacao` | Time de avaliação: `DEC` ou `AFL` (opcional) |
| `dataInicioPlanejada` | Data planejada de início (`AAAA-MM-DD`, opcional) |
| `latitude` | Latitude do site (opcional) |
| `longitude` | Longitude do site (opcional) |
| `criadoEm` | Data/hora ISO 8601 |
| `atualizadoEm` | Data/hora ISO 8601 |

Os campos de identificação e as datas são formatados como texto na planilha para preservar zeros à esquerda e o padrão ISO 8601.

Os dados relacionados ficam em **abas separadas**, uma linha por registro, sem JSON:

**Aba `Checklist`**

| Coluna | Conteúdo |
| --- | --- |
| `servicoId` | ID do serviço |
| `tarefa` | `MOS`, `INSTALACAO` ou `RFA` |
| `concluido` | `TRUE`/`FALSE` |
| `concluidoEm` | Data/hora ISO 8601 |

**Aba `Rejeicoes`**

| Coluna | Conteúdo |
| --- | --- |
| `id` | UUID da rejeição |
| `servicoId` | ID do serviço |
| `motivo` | Motivo da rejeição |
| `prazo` | Prazo de resolução (`AAAA-MM-DD`) |
| `retornoCampo` | `TRUE`/`FALSE` |
| `status` | `Pendente` ou `Resolvida` |
| `criadoEm` | Data/hora ISO 8601 |
| `resolvidoEm` | Data/hora ISO 8601 |

**Aba `Comentarios`**

| Coluna | Conteúdo |
| --- | --- |
| `id` | UUID do comentário |
| `servicoId` | ID do serviço |
| `texto` | Comentário |
| `criadoEm` | Data/hora ISO 8601 |
| `autorEmail` | E-mail do usuário que comentou |

**Aba `Anexos`**

| Coluna | Conteúdo |
| --- | --- |
| `id` | ID do arquivo no Google Drive |
| `servicoId` | ID do serviço |
| `tipo` | `TSSR`, `DOC-D`, `DWG`, `NOTA-FISCAL`, `FAM-ENTREGA`, `FAM-INSTALACAO` ou `FAM-PANORAMICA` |
| `nome` | Nome original do arquivo |
| `url` | Link do arquivo no Drive |
| `tamanho` | Tamanho em bytes |
| `mimeType` | Tipo MIME |
| `criadoEm` | Data/hora ISO 8601 |

As opções de **categoria**, **status**, **criticidade** e **projeto** ficam na aba `Configuracoes`, com as colunas `tipo`, `valor`, `ordem`, `requerAnexo`, `itemId` e `slaDias`. O backend usa essa mesma configuração na validação dos serviços. Uma opção em uso por qualquer serviço não pode ser removida nem renomeada. As listas de **responsáveis**, **responsáveis técnicos** e **responsáveis analistas** também ficam nessa aba e são usadas como sugestões no formulário (o usuário ainda pode digitar um valor novo). As listas podem ser reordenadas por arrastar e soltar e ter seus itens editados inline pelo ícone de lápis. A ordem é usada no formulário e no filtro da listagem.

As **tarefas do checklist** também ficam na aba `Configuracoes`, com `tipo = checklist`, o nome em `valor`, a ordem em `ordem`, a exigência de anexo em `requerAnexo`, o identificador estável em `itemId` e o SLA em dias úteis em `slaDias`. Elas podem ser adicionadas, removidas, renomeadas, reordenadas e ter o SLA ajustado na página de configurações. O SLA aceita valores inteiros de 1 a 365 dias úteis.

Ao abrir uma planilha criada pela versão anterior, a coluna `url` é movida para uma coluna oculta chamada `urlAntiga`, preservando os valores existentes. A URL deixa de fazer parte do modelo, do formulário e da API.

As antigas colunas JSON `anexos`, `checklist` e `rejeicoes` são migradas automaticamente para as abas `Anexos`, `Checklist` e `Rejeicoes` na primeira abertura e depois removidas da aba `Servicos`.

### Coordenadas e mapa

Latitude e longitude são opcionais e podem ser informadas em **decimal** (`-23.5505`) ou em **graus, minutos e segundos** (`23°33'01.8"S`, `23 33 01.8 S` ou `-23°33'01.8"`). Vírgula também é aceita como separador decimal.

- O app converte tudo para decimal antes de salvar, com até 8 casas decimais.
- O hemisfério (`N`, `S`, `E`, `W`) define o sinal. Para latitude são aceitos `N`/`S`; para longitude, `E`/`W`.
- A página de detalhes exibe a coordenada decimal e a equivalente em graus, além do mapa incorporado do Google Maps.
- Serviços sem coordenadas mostram um aviso na seção de localização.

### Checklist

Cada serviço tem um checklist com as tarefas configuradas em **Configurações**, exibido como uma **timeline vertical**. Cada tarefa tem um **SLA em dias úteis**, configurado na página de configurações. Clique em uma etapa para marcar ou desmarcar a tarefa. Ao concluir, um **modal pede a data de conclusão** — preenchida com o dia atual e editável. Tarefas marcadas com **Exige anexo** só podem ser concluídas quando o serviço tiver pelo menos um documento anexado: ao clicar na etapa, o app abre o **modal para anexar o documento**, que também permite ajustar a data de conclusão antes de concluir a tarefa. O estado fica na aba `Checklist`, uma linha por tarefa, e é preservado ao editar o serviço.

### Planejamento e baseline

O serviço tem uma **data planejada de início** (opcional, no cadastro e no cartão **Planejamento** da página de detalhes). A partir dela o app monta a **baseline** do checklist: cada tarefa começa no primeiro dia útil após o término da anterior e dura o seu **SLA em dias úteis**, exibindo início, fim e SLA de cada etapa. Sábados e domingos são desconsiderados. A baseline é recalculada sempre que a data ou o SLA das tarefas mudam.

### Rejeições

Cada serviço pode ter várias rejeições. Cada registro tem **motivo**, **prazo de resolução**, indicação de **retorno a campo** e status **Pendente** ou **Resolvida**.

- O formulário de cadastro fica em um **modal**.
- A seção mostra quantas estão pendentes, resolvidas e vencidas.
- Rejeições pendentes com prazo anterior à data atual aparecem como **Vencida**.
- Rejeições que exigem retorno ao site exibem a tag **Retorno a campo**.
- É possível registrar, resolver e remover rejeições.
- Ao resolver, a data de resolução é registrada automaticamente.
- Os registros ficam na aba `Rejeicoes`, uma linha por rejeição, e são preservados ao editar o serviço.

### Comentários

Cada serviço pode ter vários comentários, exibidos abaixo das rejeições na ordem mais recente.

- O formulário fica dentro da própria seção.
- Cada comentário mostra o **e-mail do autor**, o texto e a data/hora de criação.
- No Apps Script, o e-mail é obtido por `Session.getActiveUser().getEmail()`. No modo de desenvolvimento, aparece `dev@local`.
- É possível remover um comentário.
- Os registros ficam na aba `Comentarios`, uma linha por comentário.

### Anexos no Google Drive

A seção **Anexos** da página de detalhes permite enviar arquivos para sete tipos: **TSSR**, **DOC-D**, **DWG**, **Nota Fiscal**, **FAM Entrega**, **FAM Instalação** e **FAM Panorâmica**. Cada serviço pode ter vários arquivos do mesmo tipo. Todos os tipos aceitam **PDF**, **Word** e **Excel**; o tipo **DWG** aceita também arquivos `.dwg` e `.dxf`.

- Os arquivos são gravados no Drive na pasta `Rollout - Anexos`, dentro de uma subpasta por serviço no formato `Nome - AFL Code - OC [id]` (o AFL Code e a OC só aparecem quando preenchidos). O `[id]` no final é o identificador do serviço e garante que a pasta continue sendo encontrada após renomear; pastas antigas no formato `Nome [id]` são renomeadas automaticamente no próximo upload, e a pasta raiz antiga (`Gestão de Serviços - Anexos`) é renomeada para `Rollout - Anexos` na primeira utilização.
- Os metadados (`id`, `servicoId`, `tipo`, `nome`, `url`, `tamanho`, `mimeType`, `criadoEm`) ficam na aba `Anexos`, uma linha por arquivo.
- Os links são compartilhados com o domínio (`DOMAIN_WITH_LINK`) em modo leitura; se a política do domínio bloquear, o arquivo permanece acessível apenas para quem já tem permissão.
- O limite é de **40 MB por arquivo**, com barra de progresso durante a leitura e o envio. No modo de desenvolvimento (`localStorage`) o limite permanece em 2 MB.
- Arquivos próximos do limite podem esbarrar no limite de payload do `google.script.run` (50 MB já considerando a codificação base64).
- Remover um anexo envia o arquivo para a lixeira do Drive e atualiza a planilha.
- O escopo `https://www.googleapis.com/auth/drive` está declarado no `server/appsscript.json`. Na primeira execução após a atualização, o Apps Script solicita autorização do Drive. Se o upload retornar erro de permissão, faça o push, abra o editor do Apps Script, execute qualquer função e aceite a autorização do Drive; em seguida crie uma nova versão/implantação.

### Importação em massa

O botão **Importar planilha** na página de serviços abre um modal para enviar um arquivo **Excel (`.xlsx`/`.xls`) ou CSV**:

- A primeira linha deve conter os cabeçalhos. O modal oferece **Baixar modelo**: uma planilha com o cabeçalho formatado (azul = opcional, verde = OC, amarelo = obrigatório, roxo = tarefas do checklist), larguras ajustadas, filtro e uma aba **Instruções** com a regra de atualização pela OC e o preenchimento do checklist.
- Os cabeçalhos são reconhecidos pelo nome do campo ou por rótulos em português, sem diferenciar acentos, maiúsculas ou espaços (ex.: `AFL Code`, `aflCode`, `OC`, `Data de Planejamento`/`Data Planejada de Início`).
- Regra de **upsert pela OC**: se a OC da linha já existe em algum serviço, os dados desse serviço são **atualizados**; caso contrário, um novo serviço é criado. Linhas **sem OC** sempre criam um serviço novo.
- **Checklist**: colunas com o nome de uma tarefa (ex.: `MOS`, `Instalação`, `RFA`) atualizam a conclusão daquela tarefa. Aceitam `Sim`/`Não` ou uma data (`10/12/2026` ou `2026-12-10`); célula em branco marca a tarefa como pendente. O modelo baixado já inclui as tarefas configuradas.
- A OC é comparada sem espaços nas pontas e sem diferenciar maiúsculas/minúsculas. Duas linhas com a mesma OC no mesmo arquivo resultam em criação seguida de atualização.
- Datas (planejamento e checklist) são lidas como **valor de data** do Excel (qualquer formato de exibição) e também aceitam texto `dd/mm/aaaa`, `aaaa-mm-dd`, ano com 2 dígitos e a data serial do Excel.
- Cada linha é validada como no cadastro; linhas inválidas são reportadas com o número da linha e a mensagem, sem interromper as demais.
- Limite de **1000 linhas** por importação. O envio é feito em lotes de 25 linhas, com **barra de progresso** mostrando quantas já foram processadas.

O botão **Exportar Excel** baixa `servicos-AAAA-MM-DD.xlsx` no **mesmo formato** do modelo (cabeçalho formatado + colunas do checklist), então o arquivo exportado pode ser editado e reimportado sem conversão. Tarefas concluídas saem como `Sim` ou com a data (`dd/mm/aaaa`); pendentes saem como `Não`. Os **anexos** aparecem de duas formas: uma coluna por tipo de anexo (TSSR, DOC-D, DWG, Nota Fiscal e FAMs) na aba **Serviços**, com os nomes dos arquivos; e uma aba **Anexos** com o detalhe completo (serviço, OC, tipo, arquivo, link, tamanho e data).

### Implantação atual (v1.23.0)

- **Versão da implantação:** `v1.23.0` — acesso público para qualquer pessoa com o link
- **Versão interna do script:** `45`
- **Deployment ID:** `AKfycbzyrjMrCakubyUiiJ6D9TAHhQN9pPMAH2HJwXkVIV5BqIttyOtRx649JqgSKpeEWg`
- **URL do web app:**  
  https://script.google.com/a/macros/aflengenharia.com/s/AKfycbzyrjMrCakubyUiiJ6D9TAHhQN9pPMAH2HJwXkVIV5BqIttyOtRx649JqgSKpeEWg/exec
- **Acesso:** `ANYONE_ANONYMOUS` — qualquer pessoa com o link, sem login. Como o app executa como o proprietário, o link dá acesso aos dados da planilha e do Drive: compartilhe apenas com quem deve ver/editar.
- **Executar como:** `USER_DEPLOYING` — o app usa a conta do proprietário para acessar a planilha.

A v1.0.0 permanece no histórico como versão 2 do script. A v1.1.0 (versão 3) adicionou AFL Code, OC e os campos OS FAM. A v1.1.2 (versão 5) removeu o campo URL do CRUD. A v1.2.0 (versão 6) adicionou Responsável técnico e Responsável analista. A v1.3.0 (versão 7) adicionou Site Id, End Id, ID Detentora e Detentora. A v1.4.0 (versão 8) transformou o modal em etapas. A v1.5.0 (versão 9) adicionou a página de configurações. A v1.5.1 (versão 10) adicionou a ordenação. A v1.5.2 (versão 11) adicionou arrastar e soltar. A v1.6.0 (versão 12) adicionou a configuração de responsáveis. A v1.6.1 (versão 13) substituiu as setas por edição inline. A v1.7.0 (versão 14) adicionou paginação e visualizações em tabela e cartões. A v1.7.1 (versão 15) trocou os textos do seletor de visualização por ícones. A v1.7.2 (versão 16) corrigiu o espaço em branco no seletor de visualização. A v1.8.0 (versão 17) adicionou o campo Projeto e sua configuração. A v1.9.0 (versão 18) adicionou a página de detalhes. A v1.9.1 (versão 19) redesenhou a página de detalhes com resumo visual e cards. A v1.10.0 (versão 20) adicionou anexos TSSR, DOC-D e DWG com upload para o Google Drive. A v1.11.0 (versão 21) adicionou latitude, longitude e a seção de mapa na página de detalhes. A v1.12.0 (versão 22) passou a aceitar coordenadas em decimal ou graus e a exibir os dois formatos nos detalhes. A v1.12.1 (versão 23) moveu a seção de mapa para logo abaixo de Site e detentora. A v1.13.0 (versão 24) adicionou o checklist com as tarefas MOS, Instalação e RFA. A v1.14.0 (versão 25) adicionou a seção de rejeições com prazo de resolução e status. A v1.14.1 (versão 26) corrigiu o limite de colunas na migração da coluna legada `urlAntiga`, que impedia o carregamento dos serviços em planilhas com 26 colunas. A v1.14.2 (versão 27) moveu a seção de rejeições para logo abaixo do mapa. A v1.15.0 (versão 28) adicionou o retorno a campo nas rejeições e passou o formulário para um modal. A v1.15.1 (versão 29) transformou o checklist em uma timeline vertical. A v1.16.0 (versão 30) removeu o armazenamento em JSON: anexos, checklist e rejeições agora ficam em abas separadas (`Anexos`, `Checklist` e `Rejeicoes`). A v1.17.0 (versão 31) tornou as tarefas do checklist configuráveis, com ordem e exigência de anexo para conclusão. A v1.17.1 (versão 32) passou a abrir um modal de anexo ao tentar concluir uma tarefa que exige documento. A v1.17.2 (versão 33) melhorou o cabeçalho da página de detalhes, com descrição, tags e metadados do serviço. A v1.17.3 (versão 34) ajustou o espaçamento inferior do cabeçalho. A v1.17.4 (versão 35) corrigiu a sobreposição das seções sobre o cabeçalho durante o scroll. A v1.18.0 (versão 36) adicionou a seção de comentários abaixo das rejeições. A v1.18.1 (versão 37) passou a registrar o e-mail do autor de cada comentário. A v1.18.2 (versão 38) reorganizou a página de configurações em blocos de classificação, responsáveis e checklist. A v1.19.0 (versão 39) adicionou a página de cronograma com calendário de segunda a sexta. A v1.20.0 (versão 40) substituiu o calendário pelo cronograma em gráfico de Gantt, gerado pelo checklist em cascata com o SLA em dias úteis de cada tarefa. A v1.21.0 (versão 41) removeu o cronograma e passou a incluir o AFL Code e a OC no nome da pasta de anexos. A v1.22.0 (versão 42) alterou o acesso da Web App para `DOMAIN`, permitindo contas do domínio `aflengenharia.com`. A v1.22.1 (versão 43) corrigiu a implantação que estava sem o arquivo `Index.html`, gerado no build e ignorado pelo Git (rode `npm run build` antes do `clasp push`). A v1.23.0 abriu o acesso da Web App para `ANYONE_ANONYMOUS`, tornando o link público (versão 44 foi criada antes do push do manifesto e ficou sem efeito; a versão 45 é a publicada).

Para liberar o acesso a outras pessoas, altere `webapp.access` em `server/appsscript.json` para `DOMAIN` (somente o domínio) ou `ANYONE`/`ANYONE_ANONYMOUS` (público), faça o push e crie uma nova versão/implantação. Também é possível editar o acesso em **Implantar → Gerenciar implantações**.

## Testes

### Verificação de tipos

```bash
npm run typecheck
```

O frontend é escrito em TypeScript; o backend do Apps Script (`server/Code.js`) permanece em JavaScript.

### Testes locais

```bash
npm test
```

A suíte usa o test runner nativo do Node e executa o `server/Code.js` real em um sandbox (`vm`) com uma implementação em memória de `SpreadsheetApp`, `PropertiesService`, `LockService` e `Utilities`.

Ela cobre:

- criação da planilha e do cabeçalho;
- criação, listagem, ordenação, atualização e exclusão;
- preservação de `id` e `criadoEm` na atualização;
- validação de nome, categoria, status, criticidade e responsável;
- normalização e validação de latitude e longitude;
- truncamento da descrição;
- configuracao e limpeza do ambiente de teste;
- configurações padrão, salvamento e bloqueio de remoção de opções em uso;
- upload, persistência, atualização e remoção de anexos;
- checklist padrão, marcação, desmarcação e persistência das tarefas;
- configuração de tarefas do checklist com ordem, SLA e exigência de anexo;
- registro, resolução e remoção de rejeições com prazo e retorno a campo;
- registro e remoção de comentários;
- execução da suíte de integração do Apps Script sem tocar na planilha de produção.

### Ambiente de teste no Google Apps Script

O arquivo `server/Tests.js` é enviado junto com o projeto (`npm run gas:push`). Ele usa uma planilha separada, **Rollout - TESTE**, e nunca altera a planilha de produção.

Neste ambiente, a planilha de teste já foi provisionada. O ID fica em `server/TestEnvironment.js`, que é gerado por ambiente e ignorado pelo Git. Se esse arquivo não existir em outro clone, `configurarAmbienteTeste()` cria uma nova planilha automaticamente.

No editor do Apps Script:

1. Selecione a função **`configurarAmbienteTeste`** e execute.
   - Cria a planilha de teste na primeira execução ou reutiliza a existente.
   - Limpa os dados de teste.
   - Grava o ID em `GESTAO_SERVICOS_TEST_SPREADSHEET_ID`.
   - O link da planilha aparece no log de execução.
2. Selecione **`executarTestesBackend`** e execute.
   - Roda 21 testes de integração usando as funções públicas do backend.
   - O log mostra `PASS`/`FAIL` e um resumo.
   - Se houver falha, a execução termina com erro.
3. Funções auxiliares:
   - `obterStatusAmbienteTeste()`: mostra se o ambiente existe, a URL e a quantidade de registros.
   - `limparAmbienteTeste()`: remove somente os dados da planilha de teste.

O redirecionamento para a planilha de teste é feito por uma variável global em memória durante a execução dos testes. Ela é restaurada no bloco `finally`, inclusive quando um teste falha. A propriedade da planilha de produção não é modificada.

## Personalização

Categorias, status e criticidades estão em dois lugares e devem ser mantidos em sincronia:

- `src/constants.ts` — opções exibidas no formulário, filtros e tags.
- `server/Code.js` — validação no servidor (`CATEGORIAS`, `STATUS`, `CRITICIDADES`).

As cores das tags seguem os tipos do Carbon em `src/constants.ts` (`STATUS_TAG_TYPE` e `CRITICIDADE_TAG_TYPE`).
