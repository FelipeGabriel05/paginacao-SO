# Paginação SO

Simulador de algoritmos de substituição de páginas desenvolvido para a disciplina de **Sistemas Operacionais**.

O projeto tem como objetivo simular o comportamento dos principais algoritmos de substituição de páginas utilizados no gerenciamento de memória dos sistemas operacionais. A aplicação permite configurar a quantidade de frames, executar diferentes algoritmos, acompanhar o estado da memória a cada referência e comparar os resultados obtidos.

## Algoritmos implementados

O simulador implementa os seguintes algoritmos de substituição de páginas:

- **FIFO (First-In, First-Out)**
- **LRU (Least Recently Used)**
- **Ótimo (OPT)**
- **Segunda Chance / Clock**
- **NRU (Not Recently Used)**
- **LFU (Least Frequently Used)**
- **MFU (Most Frequently Used)**

## Funcionalidades

O sistema permite:

- Selecionar o algoritmo de substituição;
- Informar a quantidade de frames disponíveis;
- Carregar arquivos de referências com extensão `.trace`;
- Simular a execução das referências;
- Identificar acertos e faltas de página;
- Realizar substituições de acordo com o algoritmo selecionado;
- Calcular o número total de faltas de página;
- Calcular a taxa de faltas;
- Calcular o número de evicções;
- Calcular o número de escritas em disco;
- Exibir o conjunto residente final;
- Consultar o estado dos frames a cada referência;
- Navegar pela simulação utilizando controles de avanço e retorno;
- Comparar os algoritmos com diferentes quantidades de frames.

## Regras da simulação

A implementação segue as regras estabelecidas no enunciado da atividade.

### Frames e evicção

Uma nova página ocupa o frame livre de menor índice. A evicção somente acontece quando todos os frames estão ocupados.

Cada frame armazena as informações necessárias para identificar a página residente e controlar seu comportamento durante a execução.

### Critério de desempate

Quando duas ou mais páginas forem igualmente elegíveis para substituição segundo o algoritmo utilizado, será removida aquela que estiver residente há mais tempo.

Esse critério é aplicado utilizando o instante de carregamento da página (`carregadaEm`). Quanto menor esse valor, mais antiga é sua residência na memória.

### FIFO

Remove a página que está residente há mais tempo.

O algoritmo utiliza um ponteiro circular para controlar a próxima posição de substituição. O ponteiro avança somente quando ocorre uma evicção.

### LRU

Remove a página cujo último acesso ocorreu há mais tempo.

O controle é realizado pelo atributo `ultimoAcesso`, atualizado sempre que uma página é acessada ou carregada.

### Ótimo (OPT)

Remove a página cujo próximo acesso está mais distante no futuro.

Páginas que não serão mais utilizadas possuem prioridade para remoção. Quando duas páginas possuem a mesma distância para o próximo acesso, utiliza-se o critério de residência mais antiga.

### Segunda Chance / Clock

Utiliza uma organização circular dos frames e um ponteiro iniciado na posição zero.

O bit `R` é definido como `1` quando a página é carregada e também a cada acesso. Durante a busca por uma vítima, páginas com `R = 1` recebem uma segunda chance: o bit é zerado e o ponteiro avança até encontrar uma página elegível para substituição.

### NRU

Utiliza os bits:

- `R`: indica se a página foi referenciada;
- `M`: indica se a página foi modificada.

O bit `R` é zerado a cada quatro referências. As páginas são classificadas pela expressão:

```text
Classe = 2 × R + M
```

A página pertencente à menor classe será escolhida como vítima. Em caso de empate, será removida a página residente há mais tempo.

### LFU

Remove a página com o menor número de acessos desde que foi carregada.

O contador de acessos é reiniciado quando uma página é removida e posteriormente carregada novamente. Em caso de empate, utiliza-se a residência mais antiga.

### MFU

Remove a página com o maior número de acessos desde que foi carregada.

Assim como no LFU, o contador é reiniciado quando a página é carregada novamente. Em caso de empate, utiliza-se a residência mais antiga.

## Arquivos `.trace`

As referências de páginas são armazenadas em arquivos de texto com extensão `.trace`.

Cada linha representa uma referência e pode conter somente o número da página ou o número acompanhado do tipo de operação.

Exemplo:

```text
7
0 R
1 W
# comentário
2
3 R
```

Onde:

- `R` representa uma operação de leitura;
- `W` representa uma operação de escrita;
- Uma referência sem letra representa uma operação de leitura;
- Linhas iniciadas com `#` são comentários e devem ser ignoradas.

A informação de escrita é utilizada para controlar o bit de modificação e contabilizar as escritas em disco quando uma página modificada é removida da memória.

## Decisões de implementação

O projeto foi desenvolvido de forma modular, separando a interface gráfica, os modelos de dados, os algoritmos de substituição e as funções auxiliares.

Essa organização facilita a manutenção do código, permite implementar novos algoritmos sem alterar a lógica dos demais e evita a duplicação de operações comuns.

### Organização dos diretórios

```text
src/
├── components/
│   ├── Header/
│   ├── ConfigurationCard/
│   ├── ResultsCard/
│   ├── SimulationCard/
│   ├── HistoryCard/
│   └── ui/
│
├── pages/
│
├── pagination/
│   ├── algorithms/
│   │   ├── fifo.js
│   │   ├── lru.js
│   │   ├── optimal.js
│   │   ├── clock.js
│   │   ├── nru.js
│   │   ├── lfu.js
│   │   └── mfu.js
│   │
│   ├── models/
│   │   ├── Frame.js
│   │   └── SimulationResult.js
│   │
│   └── utils/
│       ├── criarFrames.js
│       └── parsePages.js
│
├── App.jsx
└── main.jsx
```

### Modelagem dos dados

Foram utilizadas funções construtoras para padronizar a criação das estruturas de dados utilizadas na simulação.

#### Frame

O arquivo `Frame.js` define a estrutura que representa cada posição da memória física.

Cada frame é representado por um objeto com os seguintes atributos:

| Atributo | Tipo | Descrição |
|---|---|---|
| `pagina` | Number / null | Identificador da página residente. `null` indica que o frame está vazio. |
| `modificada` | Boolean | Indica se a página sofreu alguma operação de escrita. |
| `carregadaEm` | Number / null | Instante em que a página foi carregada na memória. |
| `ultimoAcesso` | Number / null | Instante da última referência à página. |
| `acessos` | Number | Quantidade de acessos recebidos desde o carregamento. |
| `referencia` | Number | Bit de referência utilizado pelos algoritmos que precisam controlar o acesso à página. |

O índice do objeto no vetor de frames funciona como identificador da posição na memória. Assim, o primeiro frame possui índice `0`, o segundo possui índice `1` e assim sucessivamente.

A estrutura é criada pela função `criarFrame()`:

```js
export function criarFrame() {
    return {
        pagina: null,
        modificada: false,
        carregadaEm: null,
        ultimoAcesso: null,
        acessos: 0,
        referencia: 0
    };
}
```

#### Vetor de frames

A função `criarFrames(totalFrames)`, localizada em `utils/criarFrames.js`, cria um vetor com a quantidade de frames informada pelo usuário.

Cada posição do vetor recebe um objeto independente, inicializado pela função `criarFrame()`.

```js
export function criarFrames(totalFrames) {
    return Array.from(
        { length: totalFrames },
        () => criarFrame()
    );
}
```

Essa estrutura foi escolhida por permitir acesso direto aos frames por índice, facilitar a identificação de posições vazias e simplificar a implementação dos algoritmos de substituição.

A quantidade de frames é definida pelo usuário durante a configuração da simulação.

#### Resultado da simulação

O arquivo `SimulationResult.js` define a estrutura responsável por armazenar as métricas e o histórico da execução.

```js
export function criarResultado() {
    return {
        faltas: 0,
        eviccoes: 0,
        escritas: 0,
        historico: []
    };
}
```

Os atributos são:

| Atributo | Tipo | Descrição |
|---|---|---|
| `faltas` | Number | Total de faltas de página. |
| `eviccoes` | Number | Quantidade de páginas removidas da memória. |
| `escritas` | Number | Quantidade de páginas modificadas escritas em disco. |
| `historico` | Array | Armazena o estado da simulação a cada referência. |

#### Referências de páginas

As referências são armazenadas em um vetor de objetos. Cada objeto representa uma operação sobre uma página.

Exemplo:

```js
[
    { pagina: 7, operacao: "R" },
    { pagina: 0, operacao: "R" },
    { pagina: 1, operacao: "W" }
]
```

O atributo `pagina` identifica a página solicitada e `operacao` informa se a referência corresponde a uma leitura ou escrita.

A função `parsePages()`, localizada em `utils/parsePages.js`, é responsável por interpretar as referências e convertê-las para essa estrutura.

#### Histórico de execução

Para permitir a visualização passo a passo, cada algoritmo registra o estado dos frames após cada referência.

Cada entrada do histórico possui a seguinte estrutura:

| Atributo | Tipo | Descrição |
|---|---|---|
| `passo` | Number | Número da referência processada. |
| `pagina` | Number | Página solicitada. |
| `resultado` | String | Indica se ocorreu um `acerto` ou uma `falha`. |
| `frameAlterado` | Number | Índice do frame que recebeu a página ou foi identificado durante o acesso. |
| `escrita` | Boolean | Indica se ocorreu escrita em disco naquele passo. |
| `paginaEscrita` | Number / null | Identificador da página escrita em disco, quando aplicável. |
| `frames` | Array | Cópia do estado de todos os frames após a referência. |

A cópia do vetor de frames é realizada utilizando `structuredClone()`.

Essa decisão é importante porque o vetor principal continua sendo modificado durante a execução. Sem uma cópia independente, os registros anteriores do histórico poderiam refletir alterações realizadas em etapas posteriores.

### Implementação dos algoritmos

Cada algoritmo foi implementado em um arquivo JavaScript independente, localizado no diretório `pagination/algorithms`.

Todos seguem uma estrutura semelhante:

1. Inicialização dos frames e das métricas;
2. Percurso das referências;
3. Verificação de acerto ou falta de página;
4. Atualização das informações do frame;
5. Seleção de uma vítima, quando necessária;
6. Verificação de escrita em disco;
7. Registro do estado da memória no histórico;
8. Cálculo das métricas finais.

Essa padronização permite que os algoritmos recebam os mesmos parâmetros e retornem estruturas de resultado compatíveis.

### Padrões e decisões de projeto

O projeto utiliza principalmente os seguintes conceitos de organização:

**Separação de responsabilidades**

Cada módulo possui uma responsabilidade específica:

- `models`: define as estruturas de dados;
- `algorithms`: implementa as estratégias de substituição;
- `utils`: reúne funções auxiliares e operações reutilizáveis;
- `components`: apresenta as informações e permite a interação do usuário.

**Modularização**

Cada algoritmo possui seu próprio arquivo. Dessa forma, a implementação de uma estratégia não interfere diretamente nas demais.

**Padronização de interfaces**

Todos os algoritmos recebem a lista de referências e a quantidade de frames. Também retornam um objeto com as métricas e o histórico, permitindo que os componentes React apresentem os resultados sem precisar conhecer os detalhes internos de cada algoritmo.

Não foi adotado formalmente um padrão de projeto específico, como MVC ou Factory. Entretanto, a organização utiliza princípios de separação de responsabilidades, modularidade e reutilização de código.

## Métricas

Ao final de cada simulação, são apresentadas as seguintes métricas:

### Faltas de página

Quantidade de referências que não estavam presentes nos frames no momento do acesso.

### Taxa de faltas

Percentual de referências que resultaram em falta de página.

```text
Taxa de faltas = (faltas de página / número de referências) × 100
```

### Evicções

Quantidade de páginas removidas dos frames para permitir o carregamento de novas páginas.

### Escritas em disco

Quantidade de páginas modificadas que precisaram ser removidas da memória e, consequentemente, escritas em disco.

Páginas modificadas que permanecem nos frames ao final da simulação não são contabilizadas como escritas.

## Interface web

A interface foi desenvolvida utilizando React com JavaScript, Vite, HTML e CSS.

A aplicação é dividida em componentes que possuem responsabilidades específicas:

| Componente | Responsabilidade |
|---|---|
| `Header` | Apresenta o cabeçalho da aplicação. |
| `ConfigurationCard` | Permite configurar os parâmetros e iniciar a simulação. |
| `ResultsCard` | Exibe as métricas obtidas. |
| `SimulationCard` | Apresenta visualmente o estado dos frames e permite navegar pela execução. |
| `HistoryCard` | Exibe o histórico de referências, destacando o passo selecionado. |

A configuração e o resultado da simulação são compartilhados entre os componentes necessários por meio das propriedades e do gerenciamento de estado do React.

A visualização passo a passo utiliza o histórico gerado pelo algoritmo. Dessa forma, a interface não precisa executar novamente a estratégia a cada avanço ou retorno: ela apenas apresenta o estado correspondente ao passo selecionado.

## Traços utilizados nos testes

O projeto deverá funcionar com diferentes arquivos `.trace`, sem ficar limitado aos exemplos fornecidos no enunciado.

Entre os arquivos utilizados nos testes estão:

- `silberschatz2001.trace`
- `belady.trace`
- `escritas.trace`

O arquivo `silberschatz2001.trace` possui 20 referências e é utilizado para comparar os algoritmos com 3 e 4 frames.

O arquivo `belady.trace` é utilizado para analisar a anomalia de Belady.

O arquivo `escritas.trace` possui operações de leitura e escrita e permite verificar o comportamento dos bits de referência e modificação, além do cálculo de escritas em disco.

## Exemplo de execução

Uma execução equivalente ao exemplo apresentado no enunciado pode utilizar os seguintes parâmetros:

```text
Algoritmo: LRU
Frames: 3
Arquivo: silberschatz2001.trace
```

O resultado esperado é:

```text
Algoritmo: LRU
Frames: 3
Referências: 20
Faltas de página: 12
Taxa de faltas: 60.00%
Evicções: 9
Escritas em disco: 0
```

Esses valores são utilizados como referência para validar o comportamento do algoritmo LRU.

## Análise da anomalia de Belady

O simulador permite analisar a anomalia de Belady por meio do arquivo `belady.trace`.

No exemplo apresentado no enunciado, o FIFO apresenta os seguintes resultados:

| Quantidade de frames | Faltas de página |
|---:|---:|
| 3 | 9 |
| 4 | 10 |

Nesse caso, o aumento da quantidade de frames provoca um aumento no número de faltas de página.

O LRU e o algoritmo Ótimo não apresentam essa anomalia no exemplo apresentado.

## Tecnologias utilizadas

- **React:** construção da interface e gerenciamento dos componentes;
- **JavaScript:** implementação da lógica da aplicação e dos algoritmos;
- **Vite:** ferramenta de desenvolvimento e execução do projeto;
- **HTML:** estruturação dos elementos da interface;
- **CSS:** estilização e organização visual.

## Instalação

### Pré-requisitos

Para executar a aplicação, é necessário ter instalado:

- Node.js;
- npm.

Verifique as instalações:

```bash
node -v
npm -v
```

### Clonando o projeto

```bash
git clone <URL_DO_REPOSITORIO>
```

Entre na pasta do projeto:

```bash
cd paginacao-SO
```

### Instalando as dependências

```bash
npm install
```

### Executando o projeto

```bash
npm run dev
```

O Vite iniciará o servidor de desenvolvimento e exibirá no terminal o endereço local da aplicação, normalmente:

```text
http://localhost:5173
```

Abra esse endereço no navegador para acessar o simulador.

---

**Disciplina:** Sistemas Operacionais  
**Atividade:** Paginação  
**Projeto:** paginacao-SO