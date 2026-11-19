extends Node
## Global game state manager

enum MenuState { MENU, PLAYING, PAUSED, GAME_OVER, VICTORY }

var current_state := MenuState.MENU
var difficulty := "normal"
var checkpoint_data: Dictionary = {}

func _ready() -> void:
	add_to_group("game_manager")

func start_game(diff: String) -> void:
	difficulty = diff
	current_state = MenuState.PLAYING
	get_tree().change_scene_to_file("res://scenes/levels/main.tscn")

func pause_game() -> void:
	if current_state == MenuState.PLAYING:
		current_state = MenuState.PAUSED
		get_tree().paused = true

func resume_game() -> void:
	if current_state == MenuState.PAUSED:
		current_state = MenuState.PLAYING
		get_tree().paused = false

func game_over() -> void:
	current_state = MenuState.GAME_OVER
	get_tree().paused = false

func victory() -> void:
	current_state = MenuState.VICTORY

func return_to_menu() -> void:
	current_state = MenuState.MENU
	get_tree().paused = false
	get_tree().change_scene_to_file("res://scenes/ui/main_menu.tscn")

func save_checkpoint(data: Dictionary) -> void:
	checkpoint_data = data

func load_checkpoint() -> Dictionary:
	return checkpoint_data
