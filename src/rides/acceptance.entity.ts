import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('ride_acceptances')
export class AcceptanceEntity {
  @PrimaryColumn()
  id: string;

  @Column()
  rideId: string;

  @Column()
  driverId: string;

  @Column({ default: 'ACCEPTED' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
