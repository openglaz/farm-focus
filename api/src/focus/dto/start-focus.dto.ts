import { IsInt, IsString, Max, Min } from 'class-validator';

export class StartFocusDto {
  @IsInt()
  @Min(5)
  @Max(60)
  durationMinutes!: number;

  @IsString()
  placedItemId!: string;
}