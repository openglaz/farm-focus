import { IsInt, Min } from 'class-validator';

export class MoveItemDto {
    @IsInt()
    @Min(0)
    x!: number;

    @IsInt()
    @Min(0)
    y!: number;
}