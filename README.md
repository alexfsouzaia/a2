# A²

Finanças da casa: contas, cartões, contas fixas, parcelas, financiamentos, investimentos (com caixinhas e criptomoedas), metas e objetivos.

Created by A.F. de Souza.

## Ambientes

| Ambiente | Endereço | Arquivos |
|---|---|---|
| **Produção** | https://alexfsouzaia.github.io/a2/ | raiz do repositório |
| **Homologação** | https://alexfsouzaia.github.io/a2/previa/ | pasta `previa/` |

Toda mudança vai primeiro para a Homologação e só depois de aprovada é copiada para a Produção.
Os dois ambientes usam **os mesmos dados e o mesmo login**: o que for lançado na Homologação vale de verdade.

## Onde as coisas ficam

- `index.html` (telas e estilos), `app.js` (funcionamento), `projetos.js` (projetos, subcategorias e relatório), `planilha.js` (gera o Excel), `jspdf.js` (biblioteca que gera o PDF), `calc.js` (cálculos), `dados.js` (cópia no aparelho, fila sem internet e atualização ao vivo), `sw.js` (abre sem internet; só na Produção)
- Banco: projeto Supabase `oralis`, em tabelas próprias com prefixo `a2_`. O login é comum aos dois apps, o acesso é separado. Estrutura em `supabase/`.
- Código da próxima versão: branch `desenvolvimento`. `publicar-previa.sh` gera a pasta `previa/`.
- Índices do Banco Central: função `a2-indices`. Criptomoedas: preço ao vivo da Binance direto no navegador; reserva pela função `a2-cotacoes`.
- Nenhum dado financeiro fica neste repositório.
