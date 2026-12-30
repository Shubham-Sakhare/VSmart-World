package com.example.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        SavedWorldEntity::class,
        PlayerProfileEntity::class,
        PetProgressEntity::class,
        MissionProgressEntity::class,
        ParentSettingsEntity::class,
        WorldReportEntity::class,
        InventoryItemEntity::class,
        WorldEditEntity::class,
        QuizProgressEntity::class,
        WaypointEntity::class
    ],
    version = 4,
    exportSchema = false
)
abstract class VsmartDatabase : RoomDatabase() {
    abstract fun vsmartDao(): VsmartDao

    companion object {
        @Volatile private var instance: VsmartDatabase? = null

        private val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `world_edits` (
                        `worldId` TEXT NOT NULL,
                        `x` INTEGER NOT NULL,
                        `y` INTEGER NOT NULL,
                        `z` INTEGER NOT NULL,
                        `blockId` INTEGER NOT NULL,
                        PRIMARY KEY(`worldId`, `x`, `y`, `z`)
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `quiz_progress` (
                        `id` INTEGER NOT NULL,
                        `totalCorrect` INTEGER NOT NULL,
                        `totalAnswered` INTEGER NOT NULL,
                        `bestStreak` INTEGER NOT NULL,
                        `brainXp` INTEGER NOT NULL,
                        `level` INTEGER NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
            }
        }

        private val MIGRATION_3_4 = object : Migration(3, 4) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `waypoints` (
                        `id` TEXT NOT NULL,
                        `worldId` TEXT NOT NULL,
                        `name` TEXT NOT NULL,
                        `x` REAL NOT NULL,
                        `y` REAL NOT NULL,
                        `z` REAL NOT NULL,
                        `colorHex` INTEGER NOT NULL,
                        `createdAt` INTEGER NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
            }
        }

        fun getInstance(context: Context): VsmartDatabase =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    VsmartDatabase::class.java,
                    "vsmart_world.db"
                )
                    .addMigrations(MIGRATION_2_3, MIGRATION_3_4)
                    .fallbackToDestructiveMigration(dropAllTables = true)
                    .build()
                    .also { instance = it }
            }
    }
}
