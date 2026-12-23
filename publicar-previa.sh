#!/bin/sh
# Copia os arquivos para previa/ (Homologação). Para liberar na Produção, o caminho é o inverso.
cd "$(dirname "$0")"; mkdir -p previa
cp app.js projetos.js planilha.js jspdf.js calc.js dados.js config.js supabase.js fonte.woff2 *.png manifest.webmanifest previa/
sed -e 's#<title>A²#<title>A² (HOMOLOGAÇÃO)#' -e 's#/\*PREVIA-CSS\*/#.fx{position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:95;background:\#c25a00;color:\#fff;font-size:10.5px;font-weight:700;padding:3px 10px;border-radius:0 0 8px 8px;pointer-events:none;white-space:nowrap}#' -e 's#<!--PREVIA-->#<div class="fx" aria-hidden="true">Ambiente de Homologação</div>#' -e '/rel="manifest"/d' index.html > previa/index.html
