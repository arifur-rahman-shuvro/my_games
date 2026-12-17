import bpy, math, os
from mathutils import Vector
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "models")
os.makedirs(OUT, exist_ok=True)

def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
    for d in bpy.data.materials: bpy.data.materials.remove(d)

def mat(name, color, metallic=0, rough=.72):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF"); bs.inputs["Base Color"].default_value=(*color,1)
    bs.inputs["Metallic"].default_value=metallic; bs.inputs["Roughness"].default_value=rough
    return m

SKIN=mat("warm medium skin",(0.55,.29,.19)); SKINL=mat("skin highlights",(.72,.43,.3))
HAIR=mat("deep black hair",(.018,.014,.022)); BEARD=mat("black beard",(.035,.025,.027))
SHIRT=mat("charcoal black shirt",(.025,.03,.045)); PANTS=mat("ivory white cargo trousers",(.88,.85,.77))
SHOE=mat("black sneaker",(.035,.04,.05)); SOLE=mat("off-white sole",(.92,.9,.84))
EYE=mat("eye white",(.94,.91,.82)); IRIS=mat("dark brown iris",(.11,.045,.02)); GLASS=mat("purple glasses",(.19,.09,.42),.35)
CREAM=mat("warm cream panjabi",(.9,.83,.68)); EMB=mat("multicolor embroidery",(.65,.12,.32),.05)
SNAKE=mat("green patterned snake",(.19,.39,.22)); BELLY=mat("warm pale belly",(.82,.73,.48))
GOLD=mat("gold details",(.72,.48,.12),.55); RED=mat("tongue red",(.7,.035,.12))

def uv(name, loc, scale, material, parent=None, seg=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale; o.data.materials.append(material)
    if parent: o.parent=parent
    bpy.ops.object.shade_smooth(); return o

def cube(name, loc, scale, material, bevel=.04, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o=bpy.context.object; o.name=name
    o.dimensions=scale; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new("soft tailored edges","BEVEL"); mod.width=bevel; mod.segments=3
        o.modifiers.new("weighted corner normals","WEIGHTED_NORMAL")
    if parent: o.parent=parent
    return o

def cyl(name, a, b, radius, material, parent=None, vertices=20):
    mid=(Vector(a)+Vector(b))/2; direction=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=direction.length, location=mid)
    o=bpy.context.object; o.name=name; o.rotation_mode='QUATERNION'; o.rotation_quaternion=direction.to_track_quat('Z','Y')
    o.data.materials.append(material)
    if parent: o.parent=parent
    bpy.ops.object.shade_smooth(); return o

def curve(name, pts, radius, material):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=radius; c.bevel_resolution=4
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for p,co in zip(s.bezier_points,pts): p.co=co; p.handle_left_type='AUTO'; p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); o.data.materials.append(material)
    return o

def export(name):
    bpy.ops.object.select_all(action='SELECT')
    filepath=os.path.join(OUT,name)
    bpy.ops.export_scene.gltf(filepath=filepath, export_format='GLB', use_selection=True, export_apply=True)
    bpy.ops.object.select_all(action='DESELECT')
    if not os.path.exists(filepath) or os.path.getsize(filepath) < 10000:
        raise RuntimeError("GLB export failed or produced an unexpectedly small file: "+filepath)
    print("Verified", name, "size:", os.path.getsize(filepath), "bytes")

def build_shuvro():
    clear()
    # Feet, tapered legs and cargo pockets
    for x in [-.19,.19]:
        uv("sneaker toe",(x,-.12,.13),(.18,.31,.12),SHOE)
        cube("rubber sole",(x,-.1,.055),(.36,.52,.07),SOLE,.035)
        cyl("ankle",(x,0,.2),(x,0,.43),.095,PANTS)
        uv("cargo trouser leg",(x,0,.59),(.17,.19,.42),PANTS)
        cube("cargo pocket",(x*1.9,-.198,.59),(.16,.055,.22),PANTS,.025)
        cube("pocket flap",(x*1.9,-.231,.71),(.17,.025,.045),SOLE,.012)
    # torso and shirt structure
    uv("shirt torso",(0,0,1.13),(.39,.22,.48),SHIRT)
    uv("shirt shoulders",(0,0,1.48),(.46,.23,.16),SHIRT)
    cube("shirt placket",(0,-.225,1.35),(.045,.025,.47),BEARD,.008)
    for z in [1.52,1.39,1.26,1.13,1.0]:
        uv("shirt button",(0,-.245,z),(.018,.012,.018),GOLD,seg=12,rings=8)
    # collar
    cube("left collar",(-.075,-.232,1.55),(.13,.04,.12),SHIRT,.02).rotation_euler[1]=-.25
    cube("right collar",(.075,-.232,1.55),(.13,.04,.12),SHIRT,.02).rotation_euler[1]=.25
    # arms and wristwatch
    for x in [-.51,.51]:
        uv("upper sleeve",(x*.82,0,1.42),(.14,.17,.22),SHIRT)
        cyl("forearm",(x*.91,0,1.29),(x,0,1.02),.085,SHIRT)
        uv("hand",(x,-.015,.96),(.085,.07,.105),SKIN)
    cube("watch strap",(.54,-.07,1.04),(.18,.12,.055),SHOE,.02)
    cube("watch face",(.54,-.14,1.045),(.075,.025,.07),GOLD,.012)
    # neck and head
    cyl("neck",(0,0,1.52),(0,0,1.68),.105,SKIN)
    uv("face",(0,-.015,1.83),(.255,.22,.32),SKIN)
    uv("ear L",(-.255,-.015,1.84),(.06,.065,.09),SKINL); uv("ear R",(.255,-.015,1.84),(.06,.065,.09),SKINL)
    # sculpted swept hair cap plus locks
    uv("hair cap",(0,.005,2.06),(.27,.235,.17),HAIR)
    for i in range(7):
        x=-.21+i*.07
        uv("swept hair lock",(x,-.035,2.12+(.035 if i<4 else 0)),(.09,.19,.085),HAIR)
    uv("sideburn L",(-.235,-.03,1.91),(.045,.07,.13),HAIR); uv("sideburn R",(.235,-.03,1.91),(.045,.07,.13),HAIR)
    # brows, eyes, nose, moustache and short beard
    for x in [-.105,.105]:
        uv("eye white",(x,-.224,1.88),(.055,.025,.04),EYE,seg=20)
        uv("iris",(x,-.249,1.88),(.022,.012,.027),IRIS,seg=16)
        curve("eyebrow",[(x-.055,-.24,1.945),(x,-.26,1.96),(x+.055,-.24,1.945)],.018,HAIR)
    uv("nose",(0,-.26,1.81),(.045,.055,.075),SKINL)
    uv("moustache L",(-.045,-.245,1.735),(.065,.035,.025),BEARD)
    uv("moustache R",(.045,-.245,1.735),(.065,.035,.025),BEARD)
    uv("chin beard",(0,-.205,1.68),(.13,.045,.075),BEARD)
    # model is intentionally a recognizable stylized approximation, not a photo scan
    export("shuvro.glb")

def build_snake_human():
    clear()
    for x in [-.18,.18]:
        uv("white sneaker",(x,-.1,.13),(.17,.28,.11),SHOE)
        cube("sole",(x,-.1,.06),(.34,.48,.06),SOLE,.03)
        uv("white pajama leg",(x,0,.59),(.16,.17,.43),PANTS)
    uv("cream panjabi body",(0,0,1.12),(.4,.23,.58),CREAM)
    uv("panjabi hem",(0,0,.64),(.42,.235,.12),CREAM)
    cube("embroidered front placket",(0,-.237,1.35),(.09,.025,.46),EMB,.012)
    for z in [1.52,1.42,1.32,1.22,1.12]:
        uv("gold button",(0,-.257,z),(.014,.012,.014),GOLD,seg=12,rings=8)
    for x in [-.49,.49]:
        uv("panjabi sleeve",(x*.82,0,1.4),(.14,.17,.24),CREAM)
        cyl("forearm",(x*.9,0,1.27),(x,0,1.0),.075,SKIN)
        uv("hand",(x,0,.96),(.075,.07,.09),SKIN)
        cube("embroidered cuff",(x,0,1.13),(.25,.2,.1),EMB,.025)
    cyl("neck",(0,0,1.56),(0,0,1.7),.09,SKIN)
    uv("villain face",(0,-.01,1.86),(.245,.21,.3),SKIN)
    uv("villain hair",(0,.02,2.08),(.27,.23,.16),HAIR)
    for i in range(6):
        uv("hair fringe",(-.19+i*.075,-.12,2.12),(.085,.13,.07),HAIR)
    for x in [-.105,.105]:
        uv("eye",(x,-.205,1.9),(.05,.025,.04),EYE)
        uv("iris",(x,-.23,1.9),(.022,.012,.026),IRIS)
        # purple spectacle rims
        bpy.ops.mesh.primitive_torus_add(major_radius=.065, minor_radius=.012, major_segments=24, minor_segments=8, location=(x,-.238,1.9), rotation=(math.pi/2,0,0))
        bpy.context.object.name="purple glasses rim"; bpy.context.object.data.materials.append(GLASS)
    cube("glasses bridge",(0,-.245,1.9),(.06,.025,.025),GLASS,.01)
    uv("villain moustache L",(-.045,-.23,1.75),(.07,.035,.025),HAIR)
    uv("villain moustache R",(.045,-.23,1.75),(.07,.035,.025),HAIR)
    # embroidered collar
    cube("collar",(0,-.24,1.62),(.2,.04,.08),EMB,.02)
    export("snake_man_human.glb")

def build_serpent():
    clear()
    # Long S-curved body with belly underlay and patterned dorsal scales
    pts=[(-.05,0,.38),(.48,0,.27),(.78,.05,.28),(.72,.12,.55),(.28,.1,.72),(-.35,.05,.75),(-.72,0,1.02),(-.66,0,1.35),(-.18,0,1.52),(.35,0,1.7)]
    body=curve("single continuous serpent body",pts,.27,SNAKE)
    # belly ribbon as a thinner parallel curve, pale cream
    bellypts=[(x,y-.19,z-.02) for x,y,z in pts]
    belly=curve("segmented cream belly",bellypts,.13,BELLY)
    # belly segment seams
    for i in range(1,18):
        t=i/19; idx=min(int(t*(len(pts)-1)),len(pts)-2); f=t*(len(pts)-1)-idx
        p=Vector(pts[idx]).lerp(Vector(pts[idx+1]),f)
        seam=cube("belly segment seam",(p.x,p.y-.29,p.z),(.38,.018,.025),GOLD,.008)
    # human-like head with same villain identity
    uv("serpent neck",(0,-.01,1.66),(.2,.2,.25),SNAKE)
    uv("villain face",(0,-.08,1.88),(.25,.22,.29),SKIN)
    uv("hair",(0,-.01,2.1),(.27,.23,.16),HAIR)
    for i in range(6): uv("hair fringe",(-.19+i*.075,-.18,2.14),(.085,.12,.07),HAIR)
    for x in [-.105,.105]:
        uv("eye",(x,-.29,1.92),(.05,.025,.04),EYE)
        uv("iris",(x,-.315,1.92),(.022,.012,.026),IRIS)
        bpy.ops.mesh.primitive_torus_add(major_radius=.065, minor_radius=.012, major_segments=24, minor_segments=8, location=(x,-.32,1.92), rotation=(math.pi/2,0,0))
        bpy.context.object.data.materials.append(GLASS)
    cube("glasses bridge",(0,-.33,1.92),(.06,.025,.025),GLASS,.01)
    uv("moustache L",(-.045,-.3,1.76),(.07,.035,.025),HAIR); uv("moustache R",(.045,-.3,1.76),(.07,.035,.025),HAIR)
    # colorful scales along outer curve
    for i in range(22):
        t=(i+1)/24; idx=min(int(t*(len(pts)-1)),len(pts)-2); f=t*(len(pts)-1)-idx
        p=Vector(pts[idx]).lerp(Vector(pts[idx+1]),f)
        uv("colorful serpent scale",(p.x,p.y-.22,p.z+.16),(.075,.035,.055),[EMB,GOLD,SNAKE][i%3],seg=12,rings=8)
    # forked red tongue
    cyl("tongue base",(0,-.3,1.75),(0,-.53,1.73),.025,RED)
    cyl("tongue fork L",(0,-.53,1.73),(-.07,-.68,1.68),.012,RED)
    cyl("tongue fork R",(0,-.53,1.73),(.07,-.68,1.68),.012,RED)
    export("snake_man_serpent.glb")

build_shuvro()
build_snake_human()
build_serpent()
print("Exported three GLB character assets to", OUT)
