package com.contactcenter.repository;

import com.contactcenter.entity.Product;
import com.contactcenter.entity.ProductStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for Product entity
 */
@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findBySku(String sku);

    @Query("SELECT p FROM Product p WHERE p.status = ?1 ORDER BY p.name ASC")
    List<Product> findByStatus(ProductStatus status);

    @Query("SELECT p FROM Product p WHERE p.status = 'ACTIVE' ORDER BY p.name ASC")
    List<Product> findAllActive();

    @Query("SELECT p FROM Product p WHERE p.category = ?1 AND p.status = 'ACTIVE'")
    List<Product> findByCategory(String category);

    @Query("SELECT p FROM Product p WHERE p.name LIKE %?1% AND p.status = 'ACTIVE'")
    List<Product> searchByName(String name);

    @Query("SELECT p FROM Product p WHERE p.stockQuantity <= 10 AND p.status = 'ACTIVE'")
    List<Product> findLowStockProducts();

    @Query("SELECT DISTINCT p.category FROM Product p WHERE p.status = 'ACTIVE'")
    List<String> findAllCategories();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.status = 'ACTIVE'")
    long countActive();

    boolean existsBySku(String sku);
}
