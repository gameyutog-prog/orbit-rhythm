#!/bin/sh
# 使っている文字だけの書体を作る: tools/fonts.sh <ttfのある場所>
cd "$(dirname "$0")/.."
cat index.html js/*.js > /tmp/kt-chars.txt; printf '0123456789零SABC秒勝敗%%.∞' >> /tmp/kt-chars.txt
pyftsubset "$1/DelaGothicOne-Regular.ttf" --text-file=/tmp/kt-chars.txt --flavor=woff2 --output-file=lib/dela.woff2
pyftsubset "$1/ZenMaruGothic-Bold.ttf" --text-file=/tmp/kt-chars.txt --flavor=woff2 --output-file=lib/zen.woff2
