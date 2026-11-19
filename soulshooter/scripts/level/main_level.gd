extends Node2D
## Main game level with waves and boss

enum GameState { PLAYING, PAUSED, GAME_OVER, VICTORY }

var state := GameState.PLAYING
var level_phase := 0
var wave_timer := 2.0
var boss_spawned := false
var checkpoint_reached := false
var difficulty := "normal"

var difficulty_mod := {
	"easy": {"damage": 0.75, "hp": 0.75, "enemy_count": 0.6},
	"normal": {"damage": 1.0, "hp": 1.0, "enemy_count": 1.0},
	"hard": {"damage": 1.5, "hp": 1.25, "enemy_count": 1.4}
}

@onready var player: CharacterBody2D = $Player
@onready var spawn_points: Node2D = $SpawnPoints

func _ready() -> void:
	add_to_group("level")
	player.health_changed.connect(_on_player_health_changed)
	player.died.connect(_on_player_died)

func start_game(diff: String) -> void:
	difficulty = diff
	state = GameState.PLAYING
	level_phase = 0
	wave_timer = 2.0
	boss_spawned = false
	checkpoint_reached = false

func _process(delta: float) -> void:
	if state != GameState.PLAYING:
		return
	
	if player.dead:
		state = GameState.GAME_OVER
		return
	
	# Check if all enemies defeated
	var enemies = get_tree().get_nodes_in_group("enemies")
	if enemies.is_empty() and not boss_spawned:
		wave_timer -= delta
		if wave_timer <= 0:
			spawn_wave()
			wave_timer = 3.0
	
	# Checkpoint
	if level_phase >= 2 and not checkpoint_reached:
		checkpoint_reached = true
	
	# Boss spawn
	if level_phase >= 3 and not boss_spawned:
		spawn_boss()

func spawn_wave() -> void:
	var mod = difficulty_mod[difficulty]
	var enemy_types := ["grunt", "shooter", "rusher", "heavy"]
	
	match level_phase:
		0:
			for i in int(3 * mod.enemy_count):
				spawn_enemy("grunt", 800 + i * 80)
		1:
			for i in int(2 * mod.enemy_count):
				var type = enemy_types[randi() % 2]
				spawn_enemy(type, 900 + i * 100)
		2:
			for i in int(3 * mod.enemy_count):
				var type = enemy_types[randi() % 3]
				spawn_enemy(type, 900 + i * 80)
	
	level_phase += 1

func spawn_enemy(type_str: String, x_pos: float) -> void:
	var enemy: CharacterBody2D = preload("res://scenes/enemies/enemy.tscn").instantiate()
	add_child(enemy)
	
	match type_str:
		"grunt": enemy.enemy_type = enemy.EnemyType.GRUNT
		"shooter": enemy.enemy_type = enemy.EnemyType.SHOOTER
		"rusher": enemy.enemy_type = enemy.EnemyType.RUSHER
		"heavy": enemy.enemy_type = enemy.EnemyType.HEAVY
	
	enemy.setup_type()
	enemy.global_position = Vector2(x_pos, 500)

func spawn_boss() -> void:
	boss_spawned = true
	var boss: CharacterBody2D = preload("res://scenes/enemies/boss.tscn").instantiate()
	add_child(boss)
	boss.global_position = Vector2(1000, 450)
	boss.boss_defeated.connect(_on_boss_defeated)

func _on_player_health_changed(new_hp: float) -> void:
	pass

func _on_player_died() -> void:
	state = GameState.GAME_OVER

func _on_boss_defeated() -> void:
	state = GameState.VICTORY
