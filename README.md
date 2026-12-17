# My Training 2.0.1

Aplicativo web instalável para registrar o treino ABCD, caminhar e acompanhar a evolução. O app funciona offline após a primeira abertura e mantém os dados no navegador do aparelho. A publicação usa arquivos estáticos, sem dependências de instalação ou etapa de compilação.

## Atualizar no GitHub Pages

1. No iPhone, abra a versão antiga pelo ícone que tu usa para treinar. Em **Ajustes → Salvar backup completo (.json)**, guarde uma cópia no app Arquivos.
2. Extraia este ZIP. No repositório **my-training** já usado para o app, envie os arquivos extraídos diretamente para a raiz da branch configurada no Pages. Inclua `.nojekyll` e o novo `model.js`. O ZIP e o backup pessoal ficam fora do repositório.
3. Depois que o GitHub Pages publicar a alteração, abra o mesmo endereço no iPhone com internet. O cache pode entregar a versão anterior na primeira abertura. Se isso acontecer, feche e reabra o app ou atualize a página. Em **Ajustes → Sobre**, confira a versão **2.0.1**.
4. Confira o histórico, o registro corporal e o cardio. O novo app lê os registros locais da versão anterior no mesmo endereço. Se os dados estiverem em outro aparelho, navegador ou instalação, use o backup.

Para publicar pela primeira vez, selecione a branch que contém os arquivos e a pasta `/(root)` em **Settings → Pages**. No Safari, abra o endereço publicado e use **Compartilhar → Adicionar à Tela de Início**.

## Importar um backup

Em **Ajustes → Importar backup (.json)**, selecione um arquivo exportado pelo **My Training v1.0, v1.1 ou v2**. A tela mostra a quantidade de sessões, medidas e dias de cardio antes de salvar qualquer alteração.

- **Adicionar ao histórico** mantém registros locais com a mesma chave. Para treinos, a chave é data e divisão ABCD. Para medidas e cardio, é a data. Num aparelho vazio com plano padrão, a opção também recupera os ciclos e preferências do backup. Quando já há dados, preserva os ciclos locais e mantém o plano de cada sessão importada.
- **Restaurar e substituir histórico** aplica o backup completo após confirmação. Se houver registros novos no aparelho, exporte uma cópia antes de escolher essa opção.
- O cardio anterior continua com os minutos originalmente informados. Quilômetros, ritmo e número de caminhadas aparecem quando forem preenchidos. JSON é o formato de backup completo. CSV e a planilha do Excel são formatos de consulta e transferência.

## Treino e progressão

- Escolha a data e a divisão A, B, C ou D. Lance carga e repetições e confirme cada série de trabalho. O cronômetro inicia automaticamente se a opção estiver ativa. O rascunho e a posição do exercício ficam salvos. O último rascunho volta a abrir ao reentrar no app. Os demais ficam no Histórico.
- A progressão usa as duas últimas sessões finalizadas do mesmo exercício. É preciso chegar ao topo das repetições nas séries planejadas com a mesma carga, RIR-alvo da fase e técnica marcada como adequada. O app sugere a carga seguinte a partir do menor incremento que tu cadastrou para aquele equipamento. **Usar a carga** preenche as séries da sessão atual. A confirmação das séries continua manual. Registros antigos sem marcação de técnica seguem disponíveis.
- **Substituir exercício** mostra alternativas escolhidas para o exercício planejado, considerando a região muscular e o padrão de movimento. A opção fica disponível antes de lançar as séries. A carga entra no histórico do exercício realizado. A mesma seleção orienta trocas no editor do ciclo, que também permite incluir um exercício como item novo. Backups anteriores mantêm os exercícios efetivamente registrados.
- **Ajustes → Duplicar ciclo** mostra o resumo do ciclo atual e cria uma cópia editável. Confirme o nome, data, exercícios, repetições e séries das três fases. Ao confirmar, o ciclo anterior fica disponível em **Ciclos concluídos**, com dados de frequência, peso, cintura e evolução. A data de início deve vir depois das sessões já registradas no ciclo atual.

## Caminhada

Em **Treino → Registrar cardio**, informe o tempo total do dia e, se disponível, a distância em km. Se fizer duas caminhadas no mesmo dia, registre o tempo e a distância combinados e ajuste a contagem. O ritmo usa minutos e distância do mesmo registro. Para cardio sem caminhada, informe os minutos e indique zero caminhadas. Em **Evolução**, o painel mostra a soma semanal, a meta em minutos e totais de caminhadas e quilômetros preenchidos.

## Excel e armazenamento

- O CSV de treino mantém as três posições de séries, RIR e observações. Para a planilha original, copie **A:B** e **D:K** para as mesmas linhas. A coluna C e as colunas a partir de L têm fórmulas. Exercícios novos podem precisar ser cadastrados na aba Treinos do Excel.
- Para medidas corporais, copie **A:G**. O CSV de cardio inclui minutos, semana do ciclo, distância, caminhadas e ritmo. Os CSVs usam ponto e vírgula como separador e vírgula decimal.
- Os dados ficam no IndexedDB ou no armazenamento local do navegador. Fechar o app normalmente preserva os registros. Limpar os dados do navegador, desinstalar ou trocar de aparelho pode exigir restauração. Guarde os backups fora do GitHub. O cronômetro usa a hora do sistema e o alerta pode ser suprimido quando o iPhone fica bloqueado.

## Executar localmente

Abra um terminal na pasta extraída e execute:

```sh
python -m http.server 8000
```

Abra `http://localhost:8000`. Para instalar no iPhone, use o endereço HTTPS publicado pelo GitHub Pages.

`plan.js` contém o plano original. `model.js` define, valida e migra os dados. `app.js` reúne os fluxos de registro e os painéis. `sw.js` conserva os arquivos necessários ao uso offline.
