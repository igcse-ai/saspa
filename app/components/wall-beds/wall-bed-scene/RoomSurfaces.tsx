import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createRoomPlane, createTrim } from "./room-geometry";
import {
  CEILING_RAIL_DEPTH,
  CEILING_RAIL_HEIGHT,
  CEILING_RAIL_HIDE_CLEARANCE,
  CEILING_RAIL_SHOW_CLEARANCE,
  FLOOR_RAIL_DEPTH,
  FLOOR_RAIL_HEIGHT,
  FLOOR_TILE_SIZE,
  FLOOR_TEXTURE_URL,
  MOBILE_NAME_LABEL_SCALE_MULTIPLIER,
  PLASTER_TEXTURE_URL,
  ROOM_COLORS,
  WALL_SURFACE_Z,
} from "./scene-config";
import { useIsMobileCameraViewport } from "./CameraControls";

function useCeilingRailsVisible(ceilingWorldY: number) {
  const { camera } = useThree();
  const areRailsHidden = useRef(false);
  const [areRailsVisible, setAreRailsVisible] = useState(true);

  useFrame(() => {
    const distanceFromCeiling = ceilingWorldY - camera.position.y;
    const shouldHideRails = areRailsHidden.current
      ? distanceFromCeiling < CEILING_RAIL_SHOW_CLEARANCE
      : distanceFromCeiling < CEILING_RAIL_HIDE_CLEARANCE;

    if (shouldHideRails === areRailsHidden.current) {
      return;
    }

    areRailsHidden.current = shouldHideRails;
    setAreRailsVisible(!shouldHideRails);
  });

  return areRailsVisible;
}

// Match the eight staggered rows in wood floor.webp at half resolution.
function createFloorFinish() {
  const ends = [210, 61, 930, 771, 596, 923, 769, 617];
  const sheen = [0.3, 0.9, 0.15, 0.65, 0.4, 1, 0.05, 0.55];
  const sourceSize = 1024;
  const rowHeight = sourceSize / ends.length;
  const firstJoint = 67;
  const size = sourceSize / 2;
  const data = new Uint8Array(size * size * 2);
  for (let y = 0; y < size; y++) {
    // DataTexture starts at the bottom. Row zero wraps over the image edge.
    const sourceY = sourceSize - (2 * y + 1);
    const v = (sourceY + rowHeight - firstJoint) % sourceSize;
    const row = Math.floor(v / rowHeight);
    const side = Math.min(v % rowHeight, rowHeight - (v % rowHeight));
    for (let x = 0; x < size; x++) {
      const end = Math.abs(2 * x + 1 - ends[row]);
      const joint = 1 - THREE.MathUtils.smoothstep(Math.min(side, end), 0, 2.7);
      const i = (y * size + x) * 2;
      // R darkens the recessed joint, G breaks up reflections in the varnish.
      data[i] = 229 + 26 * sheen[row] - 180 * joint;
      data[i + 1] = 195 - 40 * sheen[row] + 58 * joint;
    }
  }
  const finish = new THREE.DataTexture(data, size, size, THREE.RGFormat);
  finish.wrapS = finish.wrapT = THREE.RepeatWrapping;
  finish.anisotropy = 8;
  finish.magFilter = THREE.LinearFilter;
  finish.minFilter = THREE.LinearMipmapLinearFilter;
  finish.generateMipmaps = true;
  finish.needsUpdate = true;
  return finish;
}

function RoomPlane({
  width,
  height,
  color,
  surface = "wall",
}: {
  width: number;
  height: number;
  color: string;
  surface?: "floor" | "ceiling" | "wall";
}) {
  const floor = surface === "floor";
  const loaded = useLoader(
    THREE.TextureLoader,
    floor ? FLOOR_TEXTURE_URL : PLASTER_TEXTURE_URL,
  );
  const geometry = useMemo(() => {
    const plane = createRoomPlane(width, height, surface === "wall");
    if (surface === "floor") {
      // Run planks along the room depth. Both maps share these coordinates
      // so resizing the room keeps the wood and its joints aligned.
      const { uv } = plane.attributes;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(
          i,
          (uv.getY(i) * height) / FLOOR_TILE_SIZE,
          (-uv.getX(i) * width) / FLOOR_TILE_SIZE,
        );
      }
    }
    return plane;
  }, [width, height, surface]);
  const texture = useMemo(() => {
    const map = loaded.clone();
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = floor ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping;
    map.anisotropy = floor ? 8 : 4;
    if (!floor) map.repeat.set(width / 2.4, height / 2.4);
    return map;
  }, [loaded, floor, width, height]);
  const finish = useMemo(() => (floor ? createFloorFinish() : null), [floor]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => finish?.dispose(), [finish]);

  return (
    <>
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial
        vertexColors
        color={color}
        map={texture}
        aoMap={finish}
        bumpMap={texture}
        bumpScale={floor ? 0.0014 : 0.00055}
        roughnessMap={finish}
        roughness={floor ? 0.71 : 0.91}
      />
    </>
  );
}

function RoomTrim({
  width,
  depth,
  ceiling = false,
}: {
  width: number;
  depth: number;
  ceiling?: boolean;
}) {
  const geometry = useMemo(
    () =>
      createTrim(
        width,
        depth,
        ceiling ? CEILING_RAIL_HEIGHT : FLOOR_RAIL_HEIGHT,
        ceiling ? CEILING_RAIL_DEPTH : FLOOR_RAIL_DEPTH,
      ),
    [width, depth, ceiling],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh receiveShadow scale-y={ceiling ? -1 : 1}>
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial
        vertexColors
        color={ceiling ? ROOM_COLORS.ceilingRail : ROOM_COLORS.floorRail}
        roughness={0.61}
      />
    </mesh>
  );
}

function drawWallLabelRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function useWallLabelTexture(text: string) {
  const labelTexture = useMemo(() => {
    if (typeof document === "undefined") {
      return null;
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const height = 120;

    if (!context) {
      return null;
    }

    const font = "700 48px Arial, sans-serif";

    context.font = font;

    const width = Math.ceil(context.measureText(text).width + (19 + 13) * 2);

    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    drawWallLabelRoundRect(context, 19, 21, width - 38, height - 42, 28);
    context.fillStyle = "rgba(253, 252, 248, 0.94)";
    context.fill();
    context.lineWidth = 5;
    context.strokeStyle = "#8ca084";
    context.stroke();
    context.fillStyle = "#22352b";
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, height / 2 + 1);

    const nextTexture = new THREE.CanvasTexture(canvas);

    nextTexture.colorSpace = THREE.SRGBColorSpace;
    nextTexture.anisotropy = 4;
    nextTexture.needsUpdate = true;

    return { texture: nextTexture, width };
  }, [text]);

  useEffect(() => () => labelTexture?.texture.dispose(), [labelTexture]);

  return labelTexture;
}

type WallLabelProps = {
  position: readonly [number, number, number];
  text: string;
};

function WallLabel({ position, text }: WallLabelProps) {
  const isMobileViewport = useIsMobileCameraViewport();
  const labelTexture = useWallLabelTexture(text);

  if (!labelTexture) {
    return null;
  }

  const labelHeight = 0.18 * (isMobileViewport ? MOBILE_NAME_LABEL_SCALE_MULTIPLIER : 1);

  return (
    <sprite
      position={position}
      scale={[(labelHeight * labelTexture.width) / 120, labelHeight, 1]}
      renderOrder={45}
    >
      <spriteMaterial
        toneMapped={false}
        map={labelTexture.texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}

type RoomSurfacesProps = {
  ceilingWorldY: number;
  roomCenterZ: number;
  roomDepth: number;
  roomFrontZ: number;
  roomHalfWidth: number;
  roomHeight: number;
  roomWidth: number;
  showNames: boolean;
};

export function RoomSurfaces({
  ceilingWorldY,
  roomCenterZ,
  roomDepth,
  roomFrontZ,
  roomHalfWidth,
  roomHeight,
  roomWidth,
  showNames,
}: RoomSurfacesProps) {
  const labelInset = CEILING_RAIL_DEPTH + 0.021;
  const labelY = Math.max(roomHeight - 0.252, roomHeight * 0.72) + 0.084;
  const areCeilingRailsVisible = useCeilingRailsVisible(ceilingWorldY);

  return (
    <group>
      <mesh receiveShadow position={[0, roomHeight / 2, WALL_SURFACE_Z]}>
        <RoomPlane width={roomWidth} height={roomHeight} color={ROOM_COLORS.wall} />
      </mesh>

      <mesh receiveShadow position={[0, 0, roomCenterZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <RoomPlane width={roomWidth} height={roomDepth} color="#ffffff" surface="floor" />
      </mesh>

      <mesh position={[0, roomHeight, roomCenterZ]} rotation={[Math.PI / 2, 0, 0]}>
        <RoomPlane
          width={roomWidth}
          height={roomDepth}
          color={ROOM_COLORS.ceiling}
          surface="ceiling"
        />
      </mesh>

      <mesh
        receiveShadow
        position={[-roomHalfWidth, roomHeight / 2, roomCenterZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <RoomPlane width={roomDepth} height={roomHeight} color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[roomHalfWidth, roomHeight / 2, roomCenterZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <RoomPlane width={roomDepth} height={roomHeight} color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, roomHeight / 2, roomFrontZ]}
        rotation={[0, Math.PI, 0]}
      >
        <RoomPlane width={roomWidth} height={roomHeight} color={ROOM_COLORS.frontWall} />
      </mesh>

      <group position={[0, 0, roomCenterZ]}>
        <RoomTrim width={roomWidth} depth={roomDepth} />
        <group visible={areCeilingRailsVisible} position-y={roomHeight}>
          <RoomTrim width={roomWidth} depth={roomDepth} ceiling />
        </group>
      </group>

      {showNames ? (
        <>
          <WallLabel text="Wall A" position={[0, labelY, WALL_SURFACE_Z + labelInset]} />
          <WallLabel
            text="Wall B"
            position={[roomHalfWidth - labelInset, labelY, roomCenterZ]}
          />
          <WallLabel
            text="Wall C"
            position={[-roomHalfWidth + labelInset, labelY, roomCenterZ]}
          />
        </>
      ) : null}
    </group>
  );
}
