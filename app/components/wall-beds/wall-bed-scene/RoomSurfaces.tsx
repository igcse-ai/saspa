import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { BeveledBoxGeometry } from "../geometry";
import {
  CEILING_RAIL_DEPTH,
  CEILING_RAIL_HEIGHT,
  CEILING_RAIL_HIDE_CLEARANCE,
  CEILING_RAIL_SHOW_CLEARANCE,
  FLOOR_RAIL_DEPTH,
  FLOOR_RAIL_HEIGHT,
  FLOOR_TEXTURE_REPEAT,
  FLOOR_TEXTURE_URL,
  MOBILE_NAME_LABEL_SCALE_MULTIPLIER,
  PLASTER_TEXTURE_URL,
  ROOM_COLORS,
  ROOM_WIDTH,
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

function FloorMaterial({ roomWidth }: { roomWidth: number }) {
  const loadedTexture = useLoader(THREE.TextureLoader, FLOOR_TEXTURE_URL);

  const floorTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(
      FLOOR_TEXTURE_REPEAT[0] * (roomWidth / ROOM_WIDTH),
      FLOOR_TEXTURE_REPEAT[1],
    );
    texture.center.set(0.5, 0.5);
    texture.rotation = Math.PI / 2;
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture, roomWidth]);

  useEffect(() => () => floorTexture.dispose(), [floorTexture]);

  return <meshStandardMaterial map={floorTexture} roughness={0.82} />;
}

function PlasterMaterial({ color }: { color: string }) {
  const loadedTexture = useLoader(THREE.TextureLoader, PLASTER_TEXTURE_URL);

  const plasterTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1, 1);
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture]);

  useEffect(() => () => plasterTexture.dispose(), [plasterTexture]);

  return (
    <meshStandardMaterial
      color={color}
      map={plasterTexture}
      roughness={0.94}
    />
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
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius,
    y + height,
  );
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

  const labelHeight =
    0.18 * (isMobileViewport ? MOBILE_NAME_LABEL_SCALE_MULTIPLIER : 1);

  return (
    <sprite
      position={position}
      scale={[(labelHeight * labelTexture.width) / 120, labelHeight, 1]}
      renderOrder={45}
    >
      <spriteMaterial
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
  const floorRailDepthCenter = FLOOR_RAIL_DEPTH / 2;
  const floorRailHeightCenter = FLOOR_RAIL_HEIGHT / 2;
  const ceilingRailDepthCenter = CEILING_RAIL_DEPTH / 2;
  const ceilingRailHeightCenter = CEILING_RAIL_HEIGHT / 2;
  const labelInset = CEILING_RAIL_DEPTH + 0.021;
  const labelY =
    Math.max(roomHeight - 0.252, roomHeight * 0.72) + 0.084;
  const areCeilingRailsVisible = useCeilingRailsVisible(ceilingWorldY);

  return (
    <group>
      <mesh receiveShadow position={[0, roomHeight / 2, WALL_SURFACE_Z]}>
        <planeGeometry args={[roomWidth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.wall} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, 0, roomCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[roomWidth, roomDepth]} />
        <FloorMaterial roomWidth={roomWidth} />
      </mesh>

      <mesh
        position={[0, roomHeight, roomCenterZ]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[roomWidth, roomDepth]} />
        <PlasterMaterial color={ROOM_COLORS.ceiling} />
      </mesh>

      <mesh
        receiveShadow
        position={[-roomHalfWidth, roomHeight / 2, roomCenterZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomDepth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[roomHalfWidth, roomHeight / 2, roomCenterZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomDepth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, roomHeight / 2, roomFrontZ]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[roomWidth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.frontWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[
          0,
          floorRailHeightCenter,
          WALL_SURFACE_Z + floorRailDepthCenter,
        ]}
      >
        <BeveledBoxGeometry
          args={[roomWidth, FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH]}
          radius={Math.min(FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH) * 0.42}
        />
        <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
      </mesh>

      <group visible={areCeilingRailsVisible}>
        <mesh
          receiveShadow
          position={[
            0,
            roomHeight - ceilingRailHeightCenter,
            WALL_SURFACE_Z + ceilingRailDepthCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[roomWidth, CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH]}
            radius={Math.min(CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH) * 0.42}
          />
          <meshStandardMaterial
            color={ROOM_COLORS.ceilingRail}
            roughness={0.9}
          />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={`side-ceiling-seam-${side}`}
            receiveShadow
            position={[
              side * (roomHalfWidth - ceilingRailDepthCenter),
              roomHeight - ceilingRailHeightCenter,
              roomCenterZ,
            ]}
          >
            <BeveledBoxGeometry
              args={[CEILING_RAIL_DEPTH, CEILING_RAIL_HEIGHT, roomDepth]}
              radius={
                Math.min(CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH) * 0.42
              }
            />
            <meshStandardMaterial
              color={ROOM_COLORS.ceilingRail}
              roughness={0.9}
            />
          </mesh>
        ))}

        <mesh
          receiveShadow
          position={[
            0,
            roomHeight - ceilingRailHeightCenter,
            roomFrontZ - ceilingRailDepthCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[roomWidth, CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH]}
            radius={Math.min(CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH) * 0.42}
          />
          <meshStandardMaterial
            color={ROOM_COLORS.ceilingRail}
            roughness={0.9}
          />
        </mesh>
      </group>

      {[-1, 1].map((side) => (
        <mesh
          key={`side-seam-${side}`}
          receiveShadow
          position={[
            side * (roomHalfWidth - floorRailDepthCenter),
            floorRailHeightCenter,
            roomCenterZ,
          ]}
        >
          <BeveledBoxGeometry
            args={[FLOOR_RAIL_DEPTH, FLOOR_RAIL_HEIGHT, roomDepth]}
            radius={Math.min(FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH) * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
        </mesh>
      ))}

      <mesh
        receiveShadow
        position={[
          0,
          floorRailHeightCenter,
          roomFrontZ - floorRailDepthCenter,
        ]}
      >
        <BeveledBoxGeometry
          args={[roomWidth, FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH]}
          radius={Math.min(FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH) * 0.42}
        />
        <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
      </mesh>

      {showNames ? (
        <>
          <WallLabel
            text="Wall A"
            position={[0, labelY, WALL_SURFACE_Z + labelInset]}
          />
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
