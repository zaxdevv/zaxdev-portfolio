"""Original product photography. Run with Blender: blender -b -t 6 -P render.py."""
import math
import os
import sys

import bpy  # type: ignore[import-not-found]  # Provided by Blender.
from mathutils import Vector  # type: ignore[import-not-found]

ROOT=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(ROOT,'assets'); os.makedirs(OUT,exist_ok=True)

def mat(name,c,rough=.5,metal=0,grain=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if grain:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=145;tex.inputs['Detail'].default_value=3
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=grain;bump.inputs['Distance'].default_value=.019
  m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
 return m

def lathe(name, p, m, origin=(0,0,0)):
 v=[];f=[];N=128
 for r,z in p:
  v.extend([(max(.0001,r)*math.cos(i*math.tau/N),max(.0001,r)*math.sin(i*math.tau/N),z) for i in range(N)])
 for j in range(len(p)-1):
  for i in range(N):
   a=j*N+i;b=j*N+(i+1)%N;f.append((a,b,b+N,a+N))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(m);o.location=origin
 for poly in mesh.polygons:poly.use_smooth=True
 return o

def box(name,pos,size,m,bevel=.02):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:
  b=o.modifiers.new('Soft edges','BEVEL');b.width=bevel;b.segments=4;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o

def bulb(name,r,z,m,origin=(0,0,0)):
 return lathe(name,[(r*math.sin(i*math.pi/48),z-r*math.cos(i*math.pi/48)) for i in range(49)],m,origin)

def lamp(m, origin=(0,0,0)):
 dark=mat('Dark hardware',(.039,.025,.018),.48,.3);milk=mat('Warm opal',(.9,.68,.38),.33);p=milk.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(1,.68,.31,1);p.inputs['Emission Strength'].default_value=.45
 base=lathe('Weighted base',[(0,0),(.47,0),(.506,.012),(.526,.039),(.529,.07),(.49,.19),(.437,.36),(.398,.57),(.378,.77),(.376,.86),(.36,.9),(.333,.912),(0,.912)], m,origin)
 lathe('Neck',[(0,.89),(.12,.89),(.12,1.35),(0,1.36)],dark,origin)
 shell=[(.96*math.sin(t*math.pi/2),1.25+.696*math.cos(t*math.pi/2)) for t in (i/55 for i in range(56))];o=lathe('Spun dome',[(r,z) for r,z in [(.00,1.264),(.925,1.239),(.950,1.231),(.958,1.239)]+list(reversed(shell))],m,origin)
 lathe('Opal inset',[(0,1.239),(.875,1.239),(.92,1.251),(.921,1.265),(0,1.265)],milk,origin)
 return base,o

def camera(pos,target,scale):
 bpy.ops.object.camera_add(location=pos);o=bpy.context.object;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.type='ORTHO';o.data.ortho_scale=scale;bpy.context.scene.camera=o

def light(name,pos,target,power,size,color=(1,1,1),y=None):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.energy=power;o.data.color=color;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=y or size

def setup(bg):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=22;s.cycles.use_denoising=True;s.world.color=(.11,.11,.11);s.view_settings.view_transform='AgX';s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=88
 floor=mat('Pale mineral plaster',bg,.84,0,.24);box('Sweep',(0,0,-.071),(200,200,.14),floor,0)
 light('Window',(-3.7,-3.6,6),(.2,0,0),850,3.8,(1,.89,.76),3)
 light('Bounce',(3,-1,3),(0,0,1),150,4.2,(.84,.87,1))
 light('Edge',(.6,4,4),(0,0,1.5),460,2.4,(1,.79,.63),3.7)

def render(name,w,h):
 s=bpy.context.scene;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.filepath=os.path.join(OUT,name+'.webp');bpy.ops.render.render(write_still=True)

rust=(.43,.101,.034); moss=(.136,.174,.071); chalk=(.60,.53,.42)
selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for slug,color in [('rust',rust),('moss',moss),('chalk',chalk)]:
 if selected and slug not in selected:continue
 setup((.37,.28,.21));m=mat('Satin anodised aluminium',color,.31,.52,.2);lamp(m);camera((3,-7,3.07),(0,0,.91),3.65);render('arc-'+slug,1200 if slug=='rust' else 900,820 if slug=='rust' else 615)
 if not selected or 'macro' in selected:
  camera((3,-6,3.5),(.32,0,1.48),1.66);render('material' if slug=='rust' else 'material-'+slug,760,650)
if not selected or 'room' in selected:
 setup((.24,.15,.091)); wall=mat('Limewash',(.46,.34,.23),.83,0,.37); oak=mat('Smoked oak',(.117,.056,.025),.42,0,.28);linen=mat('Tobacco linen',(.33,.216,.118),.92,0,.39); book=mat('Cream canvas',(.53,.44,.30),.81,0,.13); ink=mat('Ink',(.047,.048,.031),.65)
 box('Back wall',(0,1.7,3),(30,.2,6),wall,0);box('Console top',(0,.17,.73),(6.4,1.53,.14),oak,.035);box('Console foot',(-2.2,.38,.32),(.19,.97,.65),oak,.024);box('Console foot',(2.2,.38,.32),(.19,.97,.65),oak,.024)
 box('Framed print',(-1.28,1.49,2.05),(1.6,.09,2.06),oak,.024);box('Print paper',(-1.28,1.428,2.05),(1.5,.025,1.96),book,.002);p=box('Print form',(-1.31,1.403,2.1),(.72,.012,1.12),ink,.034);p.rotation_euler[1]=.31
 box('Book',(-.95,-.22,.84),(.87,.64,.082),linen,.012);o=box('Book',(-.99,-.21,.915),(.64,.48,.07),book,.009);o.rotation_euler.z=-.12
 ceramic=mat('Unglazed ceramic',(.29,.25,.16),.64,0,.34);lathe('Vase',[(0,0),(.16,0),(.2,.07),(.212,.21),(.18,.37),(.09,.49),(.086,.58),(.067,.58),(.058,.49),(.13,.34),(.16,.18),(.12,.05),(0,.05)],ceramic,(-1.97,.24,.8))
 before=set(bpy.data.objects)
 lamp(mat('Satin rust',rust,.31,.52,.2),(.56,-.1,.8));camera((2.3,-7,3.55),(-.42,.24,1.62),4.8)
 lamp_materials={material for obj in set(bpy.data.objects)-before if obj.type=='MESH' for material in obj.data.materials if material and material.name.startswith('Satin rust')}
 for slug,color in [('rust',rust),('moss',moss),('chalk',chalk)]:
  if selected and slug=='rust':continue
  for material in lamp_materials:material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*color,1)
  render('room' if slug=='rust' else 'room-'+slug,1120,750)
if not selected or 'catalog' in selected:
 setup((.32,.30,.23));m=mat('Olive enamel',(.14,.17,.075),.32,.48,.15);d=mat('Cord',(.03,.025,.018));lathe('Pendant',[(0,1.35),(.71,1.35),(.75,1.36),(.76,1.39),(.72,1.46),(.63,1.60),(.50,1.77),(.35,1.91),(.23,1.96),(.13,1.98),(0,1.98)],m);lathe('Cord',[(0,1.97),(.025,1.97),(.025,4),(0,4)],d);camera((2,-7,2.45),(0,0,1.65),2.72);render('pendant',780,620)
 setup((.32,.24,.18));wall=mat('Warm wall',(.51,.37,.25),.8,0,.3);box('Vertical sweep',(0,.35,2),(14,.12,7),wall);m=mat('Smoked bronze',(.23,.095,.044),.32,.64,.2);p=lathe('Backplate',[(0,0),(.47,0),(.49,.03),(.49,.08),(.44,.12),(0,.12)],m,(0,.27,1.78));p.rotation_euler.x=math.pi/2;opal=mat('Opal',(.87,.66,.42),.28);bulb('Glass globe',.30,1.78,opal,(.06,-.12,0));camera((2.75,-6,2.74),(0,0,1.78),2.2);render('wall',780,620)
