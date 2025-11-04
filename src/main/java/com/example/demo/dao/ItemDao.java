package com.example.demo.dao; // Or your correct package

import com.example.demo.model.Item;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.*;
import java.util.List;
import java.util.Optional;

@Repository
public class ItemDao {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // This RowMapper is used by all find methods
    private static final class ItemRowMapper implements RowMapper<Item> {
        @Override
        public Item mapRow(ResultSet rs, int rowNum) throws SQLException {
            Item item = new Item();
            item.setId(rs.getLong("id"));
            item.setItemName(rs.getString("item_name"));
            item.setCategory(rs.getString("category"));
            item.setDescription(rs.getString("description"));
            item.setLocation(rs.getString("location"));
            
            Date date = rs.getDate("date_reported");
            if (date != null) {
                item.setDateReported(date.toLocalDate());
            }
            
            item.setItemStatus(rs.getString("item_status"));
            item.setItemType(rs.getString("item_type"));
            item.setImagePath(rs.getString("image_path"));
            item.setReporterContact(rs.getString("reporter_contact"));
            item.setReportedbyuserid(rs.getLong("reported_by_user_id")); 
            return item;
        }
    }

    // *** NEW METHOD ***
    public Optional<Item> findById(Long id) {
        String sql = "SELECT * FROM items WHERE id = ?";
        try {
            Item item = jdbcTemplate.queryForObject(sql, new ItemRowMapper(), id);
            return Optional.of(item);
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public List<Item> findByItemType(String itemType) {
        String sql = "SELECT * FROM items WHERE item_type = ?";
        return jdbcTemplate.query(sql, new ItemRowMapper(), itemType);
    }
    
    public List<Item> findByItemStatus(String itemStatus) {
        String sql = "SELECT * FROM items WHERE item_status = ?";
        return jdbcTemplate.query(sql, new ItemRowMapper(), itemStatus);
    }

    public Item save(Item item) {
        String sql = "INSERT INTO items (item_name, category, description, location, date_reported, item_status, item_type, reporter_contact, reported_by_user_id) " +
                     "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, item.getItemName());
            ps.setString(2, item.getCategory());
            ps.setString(3, item.getDescription());
            ps.setString(4, item.getLocation());
            ps.setDate(5, java.sql.Date.valueOf(item.getDateReported()));
            ps.setString(6, item.getItemStatus());
            ps.setString(7, item.getItemType());
            ps.setString(8, item.getReporterContact());
            ps.setLong(9, item.getReportedbyuserid()); 
            return ps;
        }, keyHolder);

        long newId = keyHolder.getKey().longValue();
        item.setId(newId);
        return item;
    }

    // *** NEW METHOD ***
    public void update(Item item) {
        String sql = "UPDATE items SET item_name = ?, category = ?, description = ?, location = ?, item_status = ? WHERE id = ?";
        jdbcTemplate.update(sql,
                item.getItemName(),
                item.getCategory(),
                item.getDescription(),
                item.getLocation(),
                item.getItemStatus(),
                item.getId());
    }

    // *** NEW METHOD ***
    public void deleteById(Long id) {
        String sql = "DELETE FROM items WHERE id = ?";
        jdbcTemplate.update(sql, id);
    }

    public void updateImagePath(Long id, String imagePath) {
        String sql = "UPDATE items SET image_path = ? WHERE id = ?";
        jdbcTemplate.update(sql, imagePath, id);
    }

    public void claimItem(Long id) {
        String sql = "UPDATE items SET item_status = 'Claimed' WHERE id = ?";
        jdbcTemplate.update(sql, id);
    }
}