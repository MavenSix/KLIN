#!/bin/bash
cd /home/claude/scripts
T="hero,screen,keys,rugged,spec,layer:0,layer:12,nf:0,nf:0.33,nf:0.66,nf:1"
T2="hero,screen,keys,rugged,spec,layer:0,layer:6,layer:12,nf:0,nf:0.33,nf:0.66,nf:1"
for sz in 1280x720 1301x877 1366x768 1440x900 1512x860; do node scrub_contrast2.mjs $sz s2_$sz $T > /home/claude/exp/out/sweep2/$sz.txt 2>&1; done
for sz in 1024x768 390x844; do node scrub_contrast2.mjs $sz s2_$sz $T2 > /home/claude/exp/out/sweep2/$sz.txt 2>&1; done
echo done > /home/claude/exp/out/sweep2/DONE
