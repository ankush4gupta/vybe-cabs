import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('rides')
export class RideEntity {
  @PrimaryColumn()
  id: string;

  @Column()
  riderId: string;

  @Column('double precision')
  latitude: number;

  @Column('double precision')
  longitude: number;

  @Column({ default: 'REQUESTED' })
  status: string;

  @Column({ nullable: true })
  selectedDriverId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
