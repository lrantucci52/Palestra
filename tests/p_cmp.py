# Confronta due cartelle di foto: quante differiscono e di quanti pixel
import sys,os
from PIL import Image,ImageChops
a,b=sys.argv[1],sys.argv[2];diff=0;tot=0
for f in sorted(os.listdir(a)):
    tot+=1
    A=Image.open(os.path.join(a,f)).convert('RGB');B=Image.open(os.path.join(b,f)).convert('RGB')
    if A.size!=B.size:print('DIMENSIONE DIVERSA',f);diff+=1;continue
    bb=ImageChops.difference(A,B).getbbox()
    if bb:
        px=sum(1 for p in ImageChops.difference(A,B).getdata() if p!=(0,0,0))
        print('DIVERSA',f,bb,px,'pixel');diff+=1
print('confrontate',tot,'diverse',diff)
