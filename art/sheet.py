import sys
from PIL import Image
names=['enemy_imp','enemy_golem','enemy_wisp','enemy_brute','enemy_wraith','enemy_ogre','enemy_knight','wizard','cauldron','flask']
S=256; sheet=Image.new('RGBA',(S*5,S*2),(230,236,255,255))
for i,n in enumerate(names):
    im=Image.open(n+'.png').convert('RGBA').resize((S,S)); sheet.paste(im,((i%5)*S,(i//5)*S),im)
sheet.save(sys.argv[1])
