import { _decorator, v3, Vec3 } from 'cc';
import { IPlacement } from '../placements/IPlacement';
import { Location } from '../enums/Location';
import { HitResult } from '../enums/HitResult';
const { ccclass } = _decorator;

// x - column
// y - row

@ccclass('Shape')
export abstract class Shape<T extends IPlacement>
{
    // INFO: _placements — рабочий упорядоченный список (нужен для индексного доступа и сортировки),
    // _placementsMap — тот же набор для O(1) проверки вхождения и отсечения дубликатов по значению
    // координат (входящие Vec3 — разные объекты). Синхронизируются только через add(), удаления нет.
    protected readonly _placements:Array<T> = new Array<T>();
    protected readonly _placementsMap:Map<string, T> = new Map<string, T>();

    constructor(protected placementConstructor: new (cellPos?:Vec3, hit?:HitResult, index?:number) => T)
    {
        
    }

    protected createPlacement():T
    {
        return new this.placementConstructor(v3(), HitResult.IN, 0);
    }

    protected vec3ToKey(vec3:Vec3):string
    {
        return `${vec3.x},${vec3.y},${vec3.z}`;
    }

    public isInShape(cellPos:Vec3):boolean
    {
        const key:string = this.vec3ToKey(cellPos);

        return this._placementsMap.has(key);
    }

    public getPlacementByCellPos(cellPos:Vec3):T
    {
        const key:string = this.vec3ToKey(cellPos);

        return this._placementsMap.get(key)
    }

    // INFO: индекс ячейки в _placements по её координате в сетке.
    // Базовый вариант — линейный поиск, O(n).
    // Для шейпов с закономерной нумерацией
    // переопределять соответствующей формулой (см. RectangleShape)
    public getIndexByCellPos(cellPos:Vec3):number
    {
        for (let i = 0; i < this._placements.length; i++)
        {
            const pos:Vec3 = this._placements[i].cellPos;

            if (pos.x == cellPos.x && pos.y == cellPos.y && pos.z == cellPos.z)
                return i;
        }

        return -1;
    }

    public getCellPosByIndex(index:number):Vec3
    {
        return this._placements[index] != null ? this._placements[index].cellPos : null;
    }

    public add(cellPos:Vec3):boolean
    {
        if (cellPos == null)
            return false;
        
        const key:string = this.vec3ToKey(cellPos);

        if (this._placementsMap.has(key))
            return false;

        let placement:T = this.createPlacement();
        placement.cellPos = cellPos.clone();
        
        this._placementsMap.set(key, placement);
        this._placements.push(placement);

        return true;
    }

    public addRow(columnFrom:number, columnTo:number, row:number):void
    {
        if (columnTo < columnFrom)
        {
            const temp:number = columnFrom;
            columnFrom = columnTo;
            columnTo = temp;
        }

        for (let c:number = columnFrom; c <= columnTo; c++)
        {
            this.add(v3(c, row));
        }
    }

    public addRow2(column:number, width:number, row:number)
    {
        for (let c = 0; c < width; c++)
        {
            this.add(v3(column + c, row));
        }
    }

    public get():Array<T>
    {
        return this._placements;
    }

    public size():number
    {
        return this._placements.length;
    }

    public sort(sortFunc:(a:IPlacement, b:IPlacement) => number):void
    {
        this._placements.sort(sortFunc);
    }
}