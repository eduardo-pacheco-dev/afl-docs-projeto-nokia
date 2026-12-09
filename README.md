# Gestão de Serviços

CRUD de serviços feito com **React + Vite**, publicado como **web app do Google Apps Script** e persistido em **Google Sheets**. A interface segue o **IBM Carbon Design System** (`@carbon/react`) com tipografia **IBM Plex Sans** embarcada no bundle.

## Recursos

- Listagem com ordenação por coluna, busca, filtro por status, paginação e visualizações em **tabela** ou **cartões**.
- Criação e edição em modal com três etapas: **Informações gerais**, **Responsáveis e site** e **Identificadores**.
- Página de **Configurações** para gerenciar categorias, status, criticidades, responsáveis, responsáveis técnicos e responsáveis analistas, com arrastar e soltar e edição inline.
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
│  │  ├─ ConfigurationPage.jsx
│  │  ├─ DeleteServiceModal.jsx
│  │  ├─ ServiceFormModal.jsx
│  │  └─ ServicesTable.jsx
│  ├─ styles/index.scss       # Carbon + fontes IBM Plex locais
│  ├─ api.js                  # google.script.run ou mock local
│  ├─ mockApi.js              # modo desenvolvimento (localStorage)
│  ├─ constants.js
│  ├─ utils.js
│  ├─ App.jsx
│  └─ main.jsx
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
├─ vite.config.js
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

1. Cria a planilha **Gestão de Serviços** (se o script estiver vinculado a uma planilha, usa a planilha ativa).
2. Cria/formatar a aba `Servicos`.
3. Guarda o ID da planilha em `PropertiesService` (`GESTAO_SERVICOS_SPREADSHEET_ID`).

Se a planilha for apagada ou o ID ficar inacessível, uma nova planilha é criada no próximo acesso.

### Escopos

O `appsscript.json` declara o escopo:

```json
"https://www.googleapis.com/auth/spreadsheets"
```

## API do backend

| Função | Descrição |
| --- | --- |
| `listarServicos()` | Retorna todos os serviços ordenados por nome. |
| `obterConfiguracoes()` | Retorna as categorias, status e criticidades configurados. |
| `salvarConfiguracoes(config)` | Valida e persiste as opções, bloqueando a remoção de valores em uso. |
| `criarServico(payload)` | Valida, cria o registro e retorna o serviço com `id` e datas. |
| `atualizarServico(id, payload)` | Valida e atualiza o registro, preservando `criadoEm`. |
| `excluirServico(id)` | Remove o registro. |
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
| `oc` | OC — Ordem Complexa (opcional) |
| `osFamEntrega` | OS FAM Entrega (opcional) |
| `osFamInstalacao` | OS FAM Instalação (opcional) |
| `osFamPanoramica` | OS FAM Panorâmica (opcional) |
| `siteId` | Site Id (opcional) |
| `endId` | End Id (opcional) |
| `idDetentora` | ID Detentora (opcional) |
| `detentora` | Detentora (opcional) |
| `criadoEm` | Data/hora ISO 8601 |
| `atualizadoEm` | Data/hora ISO 8601 |

Os campos de identificação e as datas são formatados como texto na planilha para preservar zeros à esquerda e o padrão ISO 8601.

As opções de **categoria**, **status** e **criticidade** ficam na aba `Configuracoes`, com as colunas `tipo`, `valor` e `ordem`. O backend usa essa mesma configuração na validação dos serviços. Uma opção em uso por qualquer serviço não pode ser removida nem renomeada. As listas de **responsáveis**, **responsáveis técnicos** e **responsáveis analistas** também ficam nessa aba e são usadas como sugestões no formulário (o usuário ainda pode digitar um valor novo). As seis listas podem ser reordenadas por arrastar e soltar e ter seus itens editados inline pelo ícone de lápis. A ordem é usada no formulário e no filtro da listagem.

Ao abrir uma planilha criada pela versão anterior, a coluna `url` é movida para uma coluna oculta chamada `urlAntiga`, preservando os valores existentes. A URL deixa de fazer parte do modelo, do formulário e da API.

### Implantação atual (v1.7.1)

- **Versão da implantação:** `v1.7.1`
- **Versão interna do script:** `15`
- **Deployment ID:** `AKfycbzyrjMrCakubyUiiJ6D9TAHhQN9pPMAH2HJwXkVIV5BqIttyOtRx649JqgSKpeEWg`
- **URL do web app:**  
  https://script.google.com/a/macros/aflengenharia.com/s/AKfycbzyrjMrCakubyUiiJ6D9TAHhQN9pPMAH2HJwXkVIV5BqIttyOtRx649JqgSKpeEWg/exec
- **Acesso:** `MYSELF` — somente a conta que fez a implantação abre a URL.
- **Executar como:** `USER_DEPLOYING` — o app usa a conta do proprietário para acessar a planilha.

A v1.0.0 permanece no histórico como versão 2 do script. A v1.1.0 (versão 3) adicionou AFL Code, OC e os campos OS FAM. A v1.1.2 (versão 5) removeu o campo URL do CRUD. A v1.2.0 (versão 6) adicionou Responsável técnico e Responsável analista. A v1.3.0 (versão 7) adicionou Site Id, End Id, ID Detentora e Detentora. A v1.4.0 (versão 8) transformou o modal em etapas. A v1.5.0 (versão 9) adicionou a página de configurações. A v1.5.1 (versão 10) adicionou a ordenação. A v1.5.2 (versão 11) adicionou arrastar e soltar. A v1.6.0 (versão 12) adicionou a configuração de responsáveis. A v1.6.1 (versão 13) substituiu as setas por edição inline. A v1.7.0 (versão 14) adicionou paginação e visualizações em tabela e cartões. A v1.7.1 (versão 15) trocou os textos do seletor de visualização por ícones.

Para liberar o acesso a outras pessoas, altere `webapp.access` em `server/appsscript.json` para `DOMAIN` (somente o domínio) ou `ANYONE`/`ANYONE_ANONYMOUS` (público), faça o push e crie uma nova versão/implantação. Também é possível editar o acesso em **Implantar → Gerenciar implantações**.

## Testes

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
- truncamento da descrição;
- configuracao e limpeza do ambiente de teste;
- configurações padrão, salvamento e bloqueio de remoção de opções em uso;
- execução da suíte de integração do Apps Script sem tocar na planilha de produção.

### Ambiente de teste no Google Apps Script

O arquivo `server/Tests.js` é enviado junto com o projeto (`npm run gas:push`). Ele usa uma planilha separada, **Gestão de Serviços — TESTE**, e nunca altera a planilha de produção.

Neste ambiente, a planilha de teste já foi provisionada. O ID fica em `server/TestEnvironment.js`, que é gerado por ambiente e ignorado pelo Git. Se esse arquivo não existir em outro clone, `configurarAmbienteTeste()` cria uma nova planilha automaticamente.

No editor do Apps Script:

1. Selecione a função **`configurarAmbienteTeste`** e execute.
   - Cria a planilha de teste na primeira execução ou reutiliza a existente.
   - Limpa os dados de teste.
   - Grava o ID em `GESTAO_SERVICOS_TEST_SPREADSHEET_ID`.
   - O link da planilha aparece no log de execução.
2. Selecione **`executarTestesBackend`** e execute.
   - Roda 17 testes de integração usando as funções públicas do backend.
   - O log mostra `PASS`/`FAIL` e um resumo.
   - Se houver falha, a execução termina com erro.
3. Funções auxiliares:
   - `obterStatusAmbienteTeste()`: mostra se o ambiente existe, a URL e a quantidade de registros.
   - `limparAmbienteTeste()`: remove somente os dados da planilha de teste.

O redirecionamento para a planilha de teste é feito por uma variável global em memória durante a execução dos testes. Ela é restaurada no bloco `finally`, inclusive quando um teste falha. A propriedade da planilha de produção não é modificada.

## Personalização

Categorias, status e criticidades estão em dois lugares e devem ser mantidos em sincronia:

- `src/constants.js` — opções exibidas no formulário, filtros e tags.
- `server/Code.js` — validação no servidor (`CATEGORIAS`, `STATUS`, `CRITICIDADES`).

As cores das tags seguem os tipos do Carbon em `src/constants.js` (`STATUS_TAG_TYPE` e `CRITICIDADE_TAG_TYPE`).
