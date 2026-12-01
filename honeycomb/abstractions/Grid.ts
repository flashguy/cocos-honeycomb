import { _decorator, v3, Vec3 } from 'cc';
import { Cell } from './Cell';
import { Location } from '../enums/Location';
import { HitResult } from '../enums/HitResult';
import { IPlacement } from '../placements/IPlacement';
const { ccclass } = _decorator;

@ccclass('Grid')
export abstract class Grid<T extends IPlacement>
{
    protected _cell:Cell;
    protected _gap:Vec3 = v3();
    protected _anchor:Vec3 = v3();

    protected _shift:Vec3 = v3();

    protected readonly neighbors:Map<Location, Vec3> = new Map<Location, Vec3>();
    protected readonly diagonals:Map<Location, Vec3> = new Map<Location, Vec3>();
    
    protected readonly neighborsShifted:Map<Location, Vec3> = new Map<Location, Vec3>();
    protected readonly diagonalsShifted:Map<Location, Vec3> = new Map<Location, Vec3>();

    protected readonly _gridToWorldScratch:Vec3 = v3();

    public get cell():Cell { return this._cell; }
    public get gap():Vec3 { return this._gap; }
    public get anchor():Vec3 { return this._anchor; }

    constructor(protected placementConstructor: new (cellPos?:Vec3, hit?:HitResult, index?:number) => T, cell:Cell, anchor:Vec3 = v3(), gap:Vec3 = v3())
    {
        this._cell = cell;
        this._anchor = anchor;
        this._gap = gap;
    }

    protected abstract setNeighbors():void;
    protected abstract calculateGridSpecificParameters():void;

    protected createPlacement():T
    {
        return new this.placementConstructor(v3(), HitResult.IN, 0);
    }

    protected initialize():void
    {
        this.setNeighbors();
        this.calculateGridSpecificParameters();
    }

    protected getNeighbor(cellPos:Vec3, location:Location):Vec3
    {
        let resultPlacement:Vec3 = cellPos.clone();
        
        if (this.neighbors.has(location))
            return resultPlacement.add(this.neighbors.get(location));
        else
            return null;
    }

    protected getNeighborShifted(cellPos:Vec3, location:Location, notFromShifted:boolean):Vec3
    {
        let result:Vec3 = cellPos.clone();
        
        if (notFromShifted)
        {
            if (this.neighbors.has(location))
                return result.add(this.neighbors.get(location));
            else
                return null;
        }
        else
        {
            if (this.neighborsShifted.has(location))
                return result.add(this.neighborsShifted.get(location));
            else
                return null;
        }
    }

    protected getNeighborShiftedByX(cellPos:Vec3, location:Location):Vec3
    {
        return this.getNeighborShifted(cellPos, location, cellPos.x % 2 == 0);
    }

    protected getNeighborShiftedByY(cellPos:Vec3, location:Location):Vec3
    {
        return this.getNeighborShifted(cellPos, location, cellPos.y % 2 == 0);
    }
    
    protected getNeighbors(gridPoint:Vec3):Map<Location, Vec3>
    {
        return this.neighbors;
    }

    protected getNeighborsShifted(notFromShifted:boolean):Map<Location, Vec3>
    {
        if (notFromShifted)
            return this.neighbors;
        else
            return this.neighborsShifted;
    }

    protected getNeighborsShiftedByX(cellPos:Vec3):Map<Location, Vec3>
    {
        return this.getNeighborsShifted(cellPos.x % 2 == 0);
    }
    
    protected getNeighborsShiftedByY(cellPos:Vec3):Map<Location, Vec3>
    {
        return this.getNeighborsShifted(cellPos.y % 2 == 0);
    }

    // INFO: обратное преобразование линейной части gridToWorld: решаем систему
    // u = a·cx + b·cy, v = c·cx + d·cy относительно центра ячейки (halfWidth, halfHeight)
    // и округляем; результат пишется в out (или в новый Vec3)
    protected solveWorldToGrid(a:number, b:number, c:number, d:number, worldPoint:Vec3, out?:Vec3):Vec3
    {
        const determinant:number = a * d - b * c;
        const u:number = worldPoint.x - this._anchor.x;
        const v:number = worldPoint.y - this._anchor.y;

        const centerX:number = (d * this._cell.halfWidth - b * this._cell.halfHeight) / determinant;
        const centerY:number = (-c * this._cell.halfWidth + a * this._cell.halfHeight) / determinant;

        const gridX:number = (d * u - b * v) / determinant - centerX;
        const gridY:number = (-c * u + a * v) / determinant - centerY;

        return (out ?? v3()).set(Math.round(gridX), Math.round(gridY));
    }

    // INFO: гексагон шире единичного квадрата решётки — после округления искомую ячейку
    // уточняем перебором соседей через isPointInside
    protected refineByNeighborSearch(worldPoint:Vec3, cellPos:Vec3):Vec3
    {
        let found:Vec3 = null;

        for (let dx = -1; dx <= 1 && found == null; dx++)
        {
            for (let dy = -1; dy <= 1 && found == null; dy++)
            {
                const candidate:Vec3 = v3(cellPos.x + dx, cellPos.y + dy);

                if (this._cell.isPointInside(worldPoint, this.gridToWorld(candidate, this._gridToWorldScratch), false) == HitResult.IN)
                    found = candidate;
            }
        }

        return found ?? cellPos;
    }

    // INFO: хвост worldToGrid — проверка попадания; при промахе шаг к соседу и повторная
    // проверка (вторая нужна, если между ячейками есть отступ)
    protected finalizePlacement(worldPoint:Vec3, result:Vec3):T
    {
        let placement:T = new this.placementConstructor(null, HitResult.OUT);
        let hitResult:HitResult | Location = this._cell.isPointInside(worldPoint, this.gridToWorld(result, this._gridToWorldScratch), true);

        switch (hitResult)
        {
            case HitResult.IN:
            {
                placement = new this.placementConstructor(result, HitResult.IN);
                break;
            }
            default:
            {
                if (hitResult != HitResult.OUT)
                    result.add(this.neighbors.get(hitResult));

                hitResult = this._cell.isPointInside(worldPoint, this.gridToWorld(result, this._gridToWorldScratch), false);

                if (hitResult == HitResult.IN)
                    placement = new this.placementConstructor(result, HitResult.IN);

                break;
            }
        }

        return placement;
    }

    public abstract gridToWorld(cellPos:Vec3, out?:Vec3):Vec3;
    public abstract worldToGrid(worldPoint:Vec3):T;

    public getCellNeighbor(cellPos:Vec3, location:Location):Vec3
    {
        return this.getNeighbor(cellPos, location);
    }

    public getCellNeighbors(cellPos:Vec3):Map<Location, Vec3>
    {
        return this.getNeighbors(cellPos);
    }

    public getDistance(gridStartPos:Vec3, gridEndPos:Vec3):number
    {
        return Vec3.distance(gridStartPos, gridEndPos);
    }
    
    public offsetToCube(vec:Vec3):Vec3
    {
        return vec;
    }
    
    public cubeToOffset(vec:Vec3):Vec3
    {
        return vec;
    }
}