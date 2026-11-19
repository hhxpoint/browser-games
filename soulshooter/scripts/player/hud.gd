extends Control
## Heads-up display for player stats

@onready var hp_bar: ProgressBar = $HPBar
@onready var stamina_bar: ProgressBar = $StaminaBar
@onready var weapon_label: Label = $WeaponLabel
@onready var ammo_label: Label = $AmmoLabel
@onready var grenade_indicator: TextureRect = $GrenadeIndicator
@onready var flash_indicator: TextureRect = $FlashIndicator
@onready var wave_label: Label = $WaveLabel

var player: CharacterBody2D

func _ready() -> void:
	player = get_tree().get_first_node_in_group("player")
	if player:
		player.health_changed.connect(_on_health_changed)
		player.stamina_changed.connect(_on_stamina_changed)
		player.weapon_changed.connect(_on_weapon_changed)

func _process(delta: float) -> void:
	if not player:
		player = get_tree().get_first_node_in_group("player")
		return
	
	# Update HP
	hp_bar.value = player.hp
	hp_bar.max_value = player.max_hp
	
	# Update stamina
	stamina_bar.value = player.stamina
	
	# Update ammo
	var weapon = player.get_current_weapon_name()
	ammo_label.text = "AMMO: " + str(player.ammo.get(weapon, "INF"))
	
	# Update skill cooldowns
	grenade_indicator.modulate = Color.WHITE if player.grenade_cooldown <= 0 else Color.GRAY
	flash_indicator.modulate = Color.WHITE if player.flash_cooldown <= 0 else Color.GRAY
	
	# Wave indicator
	var level = get_tree().get_first_node_in_group("level")
	if level:
		wave_label.text = "WAVE " + str(level.level_phase + 1)

func _on_health_changed(new_hp: float) -> void:
	hp_bar.value = new_hp

func _on_stamina_changed(new_stamina: float) -> void:
	stamina_bar.value = new_stamina

func _on_weapon_changed(weapon_name: String) -> void:
	weapon_label.text = "WEAPON: " + weapon_name.to_upper()
