import { Environment, PerspectiveCamera, useTexture } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { materialPalettes } from '../data/palettes';
import * as THREE from 'three';
import { room } from '../data/room';
import RoomAtmosphere from './room/RoomAtmosphere';
import RoomShell from './room/RoomShell';
import BookshopGarden, { bookshopAtmosphere, bookshopRoom } from './room/BookshopGarden';
import { resolveAtmosphere, resolveRenderQuality } from './room/roomConfig';
import BookshopWalkRig from './camera/BookshopWalkRig';
import RoomFurniture from './room/RoomFurniture';
import PostFX from './PostFX';
import { ModelChair, ModelShelf, ModelTable, shelfSurfaces } from './room/BookshopModels';

const categories = [
  { id: 'fiction', label: 'Fiction', x: -2.7 },
  { id: 'history', label: 'History', x: -0.9 },
  { id: 'nature', label: 'Nature', x: 0.9 },
  { id: 'art', label: 'Art', x: 2.7 },
];

function CoverVolume({ book, size }) {
  const texture = useTexture(`/covers/${book.id}.jpg`);
  texture.colorSpace = THREE.SRGBColorSpace;
  return <>
    <mesh castShadow receiveShadow position={[0, 0, -0.018]}><boxGeometry args={[size[0] + 0.018, size[1] + 0.015, 0.055]} /><meshStandardMaterial color="#31251e" roughness={0.85} /></mesh>
    <mesh position={[0, 0, 0.014]}><planeGeometry args={size} /><meshStandardMaterial map={texture} roughness={0.86} /></mesh>
  </>;
}

function SpineVolume({ book, size }) {
  const [width, height] = size;
  const cloth = "#292b31";
  const binding = useMemo(() => {
    const shape = new THREE.PlaneGeometry(width, height, 16, 1);
    const positions = shape.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const across = 2 * positions.getX(i) / width;
      positions.setZ(i, 0.013 * (1 - across * across));
    }
    shape.computeVertexNormals();
    return shape;
  }, [width, height]);
  useEffect(() => () => binding.dispose(), [binding]);
  const leafEdges = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d0bf99';
    ctx.fillRect(0, 0, 128, 16);
    for (let x = 2; x < 128; x += 3) {
      ctx.fillStyle = x % 4 ? '#a8906d' : '#edddba';
      ctx.fillRect(x, 0, 1, 16);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, []);
  useEffect(() => () => leafEdges.dispose(), [leafEdges]);
  const texture = useMemo(() => {
    const palette = materialPalettes[book.materialPalette] || materialPalettes.charcoal;
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const styles = ['gothic', 'label', 'linen', 'raised-bands', 'modern'];
    const signature = [...book.id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 0);
    const style = styles[signature % styles.length];
    ctx.fillStyle = palette.cloth;
    ctx.fillRect(0, 0, 128, 512);
    ctx.fillStyle = "#12151a83";
    ctx.fillRect(0, 0, 128, 512);
    const rib = style === 'raised-bands' ? 6 : style === 'linen' ? 3 : 4;
    for (let y = 0; y < 512; y += rib) {
      ctx.fillStyle = y % 7 < 3 ? '#ffffff19' : '#00000022';
      ctx.fillRect(0, y, 128, style === 'linen' ? 1 : 2);
    }
    if (style !== 'modern') {
      ctx.fillStyle = '#00000019';
      for (let x = 0; x < 128; x += style === 'linen' ? 3 : 7) ctx.fillRect(x, 0, 1, 512);
    }
    ctx.strokeStyle = palette.foil;
    ctx.fillStyle = palette.foil;
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 8, 116, 496);
    if (style === 'gothic') {
      ctx.strokeRect(10, 14, 108, 484);
      ctx.strokeRect(16, 20, 96, 472);
      for (const y of [54, 458]) {
        ctx.beginPath();
        ctx.moveTo(64, y - 14); ctx.lineTo(82, y); ctx.lineTo(64, y + 14); ctx.lineTo(46, y);
        ctx.closePath(); ctx.stroke();
      }
    } else if (style === 'raised-bands') {
      for (const y of [28, 83, 421, 476]) {
        ctx.fillStyle = '#00000044'; ctx.fillRect(0, y, 128, 9);
        ctx.fillStyle = palette.foil; ctx.fillRect(14, y, 100, 2);
      }
    } else if (style === 'label') {
      ctx.fillStyle = '#191c23'; ctx.fillRect(13, 100, 102, 312);
      ctx.strokeStyle = '#594636'; ctx.strokeRect(19, 107, 90, 298);
      ctx.fillStyle = palette.foil;
    } else if (style === 'modern') {
      ctx.fillRect(22, 38, 84, 17);
      ctx.fillRect(22, 449, 27, 27);
    } else {
      ctx.fillRect(24, 38, 80, 2);
      ctx.fillRect(24, 474, 80, 2);
    }
    ctx.save();
    ctx.translate(64, 256);
    ctx.rotate(style === 'modern' ? Math.PI / 2 : -Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.font = style === 'modern' ? 'bold 35px sans-serif'
      : style === 'linen' ? 'italic 39px Georgia' : 'bold 33px Georgia';
    const title = style === 'linen' ? book.title : book.title.toUpperCase();
    ctx.fillText(title, 0, style === 'label' ? 2 : 8, style === 'label' ? 280 : 380);
    if (style === 'label' && book.author) {
      ctx.font = '19px Georgia';
      ctx.fillText(book.author, 0, 28, 264);
    }
    ctx.restore();
    const result = new THREE.CanvasTexture(canvas); result.colorSpace = THREE.SRGBColorSpace; result.anisotropy = 4;
    return result;
  }, [book.id, book.title, book.author, book.materialPalette]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <>
    <mesh castShadow receiveShadow position={[0, 0, -0.104]}>
      <boxGeometry args={[width - 0.014, height - 0.018, 0.214]} />
      <meshStandardMaterial color="#c8b993" roughness={1} />
    </mesh>
    <mesh position={[0, height / 2 - 0.0088, -0.104]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width - 0.014, 0.213]} />
      <meshStandardMaterial map={leafEdges} roughness={0.97} />
    </mesh>
    <mesh position={[0, 0, -0.2112]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[width - 0.014, height - 0.018]} />
      <meshStandardMaterial map={leafEdges} roughness={0.97} />
    </mesh>
    {[-1, 1].map((side) => <mesh key={side} castShadow receiveShadow position={[side * (width / 2 - 0.004), 0, -0.105]}>
      <boxGeometry args={[0.008, height, 0.224]} />
      <meshStandardMaterial color={cloth} roughness={0.94} />
    </mesh>)}
    <mesh geometry={binding} position={[0, 0, 0.008]} castShadow receiveShadow>
      <meshStandardMaterial map={texture} bumpMap={texture} bumpScale={0.0008} roughness={0.92} />
    </mesh>
  </>;
}

function PrintedFace({ text, size, position, rotation, paper = false, noteCard = false }) {
  const [width, height] = size;
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = noteCard ? 1024 : 512;
    canvas.height = Math.round(canvas.width * height / width);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = noteCard ? '#eee2c9' : paper ? '#eee0bf' : '#443528';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = paper ? '#493624' : '#e4cf9c';
    const fontSize = Math.min(48, canvas.height * 0.55);
    ctx.font = `${paper ? 'italic ' : ''}${fontSize}px Georgia`;
    ctx.textAlign = 'center';
    const lines = noteCard ? text.trim().split(/\r?\n/) : text.split(' ').reduce((rows, word) => {
      const last = rows.at(-1);
      if (last && ctx.measureText(last + ' ' + word).width < 422) rows[rows.length - 1] += ' ' + word;
      else rows.push(word);
      return rows;
    }, []);
    if (noteCard) {
      const inset = 82;
      let typeSize = 43;
      const setType = () => { ctx.font = `${typeSize}px Georgia, serif`; };
      setType();
      while (typeSize > 12 && lines.some((line) => ctx.measureText(line).width > canvas.width - 2 * inset)) {
        typeSize -= 1;
        setType();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const leading = typeSize * 1.5;
      lines.forEach((line, index) => ctx.fillText(line, inset, canvas.height / 2 + (index - (lines.length - 1) / 2) * leading));
    } else {
      lines.forEach((line, index) => ctx.fillText(line, 256, canvas.height / 2 + fontSize * 0.32 + (index - (lines.length - 1) / 2) * 57, 430));
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [text, width, height, paper, noteCard]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh position={position} rotation={rotation}>
    <planeGeometry args={size} />
    {noteCard ? <meshBasicMaterial map={texture} side={THREE.DoubleSide} toneMapped={false} />
      : <meshStandardMaterial map={texture} side={paper ? THREE.DoubleSide : THREE.FrontSide} roughness={0.89} />}
  </mesh>;
}

function Book({ book, position, size, selectedId, onSelect, onHover, faceOut = false }) {
  const spine = book.spineOnly && !faceOut;
  const moving = useRef(null);
  const progress = useRef(0);
  useFrame(({ camera }, delta) => {
    const mesh = moving.current;
    progress.current = THREE.MathUtils.damp(progress.current, selectedId === book.id ? 1 : 0, 7, delta);
    const pull = THREE.MathUtils.smoothstep(progress.current, 0, 0.56);
    const lift = THREE.MathUtils.smoothstep(progress.current, 0.53, 0.85);
    const turn = THREE.MathUtils.smoothstep(progress.current, 0.58, 1);
    mesh.position.set(0, 0.15 * lift, 0.33 * pull);
    if (turn === 0) {
      mesh.rotation.set(0, 0, 0);
      return;
    }
    const localCamera = mesh.parent.worldToLocal(camera.position.clone());
    const facing = Math.atan2(localCamera.x, localCamera.z - 0.33);
    mesh.rotation.y = turn * (facing + (book.blurb ? spine ? -1.45 : 2.78 : 0.56));
    mesh.rotation.x = 0.1 * turn;
  });
  return <group position={position} onClick={(event) => { event.stopPropagation(); onSelect(book); }}
    onPointerEnter={(event) => { event.stopPropagation(); document.body.style.cursor = 'pointer'; onHover(book); }}
    onPointerLeave={() => { document.body.style.cursor = ''; onHover(null); }}>
    <group ref={moving}>
      {spine ? <SpineVolume book={book} size={size} /> : <CoverVolume book={book} size={size} />}
      {book.blurb && selectedId === book.id && <PrintedFace text={book.blurb} size={spine ? [0.218, size[1] - 0.006] : [size[0] + 0.014, size[1] + 0.011]} position={spine ? [size[0] / 2 + 0.001, 0, -0.105] : [0, 0, -0.046]} rotation={spine ? [0, Math.PI / 2, 0] : [0, Math.PI, 0]} />}
    </group>
  </group>;
}

function Bookcase({ x, label, books, owner = false, ...interaction }) {
  const covers = books.filter((book) => !book.spineOnly);
  const spines = books.filter((book) => book.spineOnly);
  const rows = [
    { row: spines.slice(8), level: 0, size: [0.16, 0.47], pitch: 0.16, skin: 0 },
    { row: spines.slice(0, 8), level: 1, size: [0.16, 0.47], pitch: 0.16, skin: 0 },
    { row: covers.slice(0, 4), level: 2, size: [0.31, 0.46], pitch: 0.328, skin: 0.0075 },
    { row: covers.slice(4, 8), level: 3, size: [0.31, 0.46], pitch: 0.328, skin: 0.0075 },
  ];
  return <group position={[x, 0, owner ? -1.88 : -3.55]} rotation={[0, owner ? Math.PI / 2 : 0, 0]}>
    <ModelShelf personal={owner} />
    {label && <PrintedFace text={label} size={[0.26, 0.036]} position={[0, shelfSurfaces[3] - 0.02, 0.252]} paper />}
    {rows.flatMap(({ row, level, size, pitch, skin }) => row.map((book, index) =>
      <Book key={book.id} book={book} position={[(index - (row.length - 1) / 2) * pitch, shelfSurfaces[level] + size[1] / 2 + skin + 0.002, 0.195]} size={size} {...interaction} />
    ))}
  </group>;
}

function CenterTable({ books, card, ...interaction }) {
  const surface = 0.54885 * 1.25;
  const bookX = (index) => (index - (books.length - 1) / 2) * 0.36 - 0.12;
  return <group position={[0, 0, 0.35]}>
    <ModelTable />
    {card?.text && <PrintedFace text={card.text} size={[0.64, 0.18]} position={[0.08, surface + 0.067, 0.30]} rotation={[-0.82, 0, 0]} paper noteCard />}
    {books.map((book, index) => <Book key={book.id} book={book} position={[bookX(index), surface + 0.224, -0.14]} size={[0.31, 0.43]} faceOut {...interaction} />)}
  </group>;
}

function ShopDoor({ onExit }) {
  const [hovered, setHovered] = useState(false);
  const wood = useTexture('/models/wooden_bookshelf_worn/textures/wooden_bookshelf_worn_diff_1k.jpg');
  wood.colorSpace = THREE.SRGBColorSpace;
  return <group position={[-5.025, 0, -0.40]} rotation={[0, Math.PI / 2, 0]}
    onClick={(event) => { event.stopPropagation(); onExit(); }}
    onPointerEnter={() => { setHovered(true); document.body.style.cursor = 'pointer'; }}
    onPointerLeave={() => { setHovered(false); document.body.style.cursor = ''; }}>
    <mesh position={[0, 1.145, 0.008]} receiveShadow>
      <boxGeometry args={[1.25, 2.29, 0.06]} />
      <meshStandardMaterial color="#42352a" roughness={0.96} />
    </mesh>
    {[-0.62, 0.62].map((x) => <mesh key={x} position={[x, 1.17, 0.06]} castShadow receiveShadow>
      <boxGeometry args={[0.09, 2.34, 0.10]} />
      <meshStandardMaterial color="#9c8871" map={wood} roughness={0.8} />
    </mesh>)}
    <mesh position={[0, 2.31, 0.06]} castShadow receiveShadow>
      <boxGeometry args={[1.33, 0.09, 0.10]} />
      <meshStandardMaterial color="#9c8871" map={wood} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.13, 0.06]} receiveShadow>
      <boxGeometry args={[1.13, 2.24, 0.06]} />
      <meshStandardMaterial color="#b5a28b" map={wood} roughness={0.84} />
    </mesh>
    <mesh position={[0.43, 1.12, 0.116]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.039, 0.039, 0.014, 24]} />
      <meshStandardMaterial color="#997848" metalness={0.72} roughness={0.39} />
    </mesh>
    <mesh position={[0.43, 1.12, 0.16]} castShadow>
      <sphereGeometry args={[0.036, 20, 16]} />
      <meshStandardMaterial color="#b79866" metalness={0.7} roughness={0.29}
        emissive="#cfac70" emissiveIntensity={hovered ? 0.27 : 0} />
    </mesh>
  </group>;
}

function Content({ books, curation, onSelect, onHover, viewId, selectedId, visit, onExit, onWriteNote }) {
  const night = Boolean(curation);
  const atmosphere = bookshopAtmosphere(resolveAtmosphere(room.atmosphereSystem, curation?.atmosphere?.preset || 'winter-afternoon'), night);
  const quality = resolveRenderQuality(room.renderQuality);
  const tableBooks = (curation?.table || []).map((id) => books.find((book) => book.id === id))
    .filter(Boolean);
  const tableIds = new Set(tableBooks.map((book) => book.id));
  const onShelf = books.filter((book) => !tableIds.has(book.id));
  return <>
    <PerspectiveCamera makeDefault position={[-0.35, 1.85, 4.35]} fov={60} onUpdate={(camera) => camera.lookAt(0, 1.23, -1.6)} />
    <BookshopWalkRig viewId={viewId} visit={visit} />
    <RoomAtmosphere preset={atmosphere} quality={quality} localOnly />
    <Environment files="/environment/decor_shop_1k.hdr" environmentIntensity={night ? 0.5 : 0.8} />
    <ambientLight intensity={curation ? 0.16 : 0.3} color={curation ? "#d9c4a4" : "#fff0da"} />
    {curation ? <>
      <pointLight position={[0, 2.55, 0.8]} intensity={18} distance={8} decay={2} color="#ffc785" />
      <mesh position={[0, 2.95, 0.35]}><cylinderGeometry args={[0.22, 0.36, 0.28, 24]} /><meshStandardMaterial color="#c9a16e" emissive="#cc8b44" emissiveIntensity={0.4} /></mesh>
    </> : null}
    <RoomShell room={bookshopRoom} atmosphere={atmosphere} />
    <BookshopGarden night={night} />
    <ShopDoor onExit={onExit} />
    <group onClick={(event) => { event.stopPropagation(); onWriteNote(); }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}>
      <PrintedFace text="Leave a note" size={[0.19, 0.13]} position={[2.40, 0.557, -1.46]} rotation={[-Math.PI / 2, 0, 0]} paper />
    </group>
    <RoomFurniture room={bookshopRoom} atmosphere={atmosphere} quality={quality} chair={<ModelChair />} />
    {categories.map((category) => <Bookcase key={category.id} x={category.x} label={category.label} books={onShelf.filter((book) => book.shelf === category.id).sort((a,b) => a.slot - b.slot)} selectedId={selectedId} onSelect={onSelect} onHover={onHover} />)}
    <Bookcase x={-4.47} books={books.filter((book) => book.shelf === 'permanent')} owner selectedId={selectedId} onSelect={onSelect} onHover={onHover} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, 0.35]} receiveShadow><planeGeometry args={[3.15, 2.15]} /><meshStandardMaterial color={night ? '#a08b70' : '#cec3aa'} roughness={1} /></mesh>
    <CenterTable books={tableBooks} card={curation?.cards?.[0]} selectedId={selectedId} onSelect={onSelect} onHover={onHover} />
    <PostFX postfx={atmosphere.postfx} focusPoint={[0, 1.1, -1.5]} quality={quality} />
  </>;
}

export default function BookstoreScene(props) {
  return <Canvas shadows="soft" dpr={[1, 1.5]} gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping }}>
    <React.Suspense fallback={null}><Content {...props} /></React.Suspense>
  </Canvas>;
}
